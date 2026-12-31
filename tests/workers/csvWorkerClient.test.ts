
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CsvWorkerRequest,
  CsvWorkerResponse,
} from '../../src/workers/csvDispatch';

let mockWorkers: MockWorker[] = [];

let postMessageBehavior:
  | ((request: CsvWorkerRequest) => void)
  | undefined;

class MockWorker {
  onmessage: ((event: MessageEvent<CsvWorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;

  postMessage = vi.fn<(request: CsvWorkerRequest) => void>((request) => {
    postMessageBehavior?.(request);
  });

  terminate = vi.fn();

  constructor() {
    mockWorkers.push(this);
  }
}

function getLatestWorker(): MockWorker | undefined {
  return mockWorkers[mockWorkers.length - 1];
}

const LARGE_CSV = 'a'.repeat(256 * 1024 + 1);
const WORKER_TIMEOUT_MS = 120_000;

async function loadClient() {
  vi.resetModules();
  return import('../../src/workers/csvWorkerClient');
}

describe('CSV Worker Client', () => {
  beforeEach(() => {
    mockWorkers = [];
    postMessageBehavior = undefined;

    vi.stubGlobal('Worker', MockWorker as unknown as typeof Worker);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('sends large CSV requests to the worker and resolves its response', async () => {
    postMessageBehavior = (request) => {
      getLatestWorker()?.onmessage?.({
        data: {
          id: request.id,
          result: { ok: true, data: 'processed' },
        },
      } as MessageEvent<CsvWorkerResponse>);
    };

    const { executeCsvAction } = await loadClient();

    const result = await executeCsvAction<string>({
      type: 'parse',
      rawText: LARGE_CSV,
    });

    expect(getLatestWorker()?.postMessage).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ ok: true, data: 'processed' });
  });

  it('returns an error when worker construction fails', async () => {
    class FailingWorker {
      constructor() {
        throw new Error('Worker construction failed');
      }
    }

    vi.stubGlobal('Worker', FailingWorker as unknown as typeof Worker);

    const { executeCsvAction } = await loadClient();

    const result = await executeCsvAction({
      type: 'parse',
      rawText: LARGE_CSV,
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toContain('worker could not be started');
    }
  });

  it('cleans up the pending request when postMessage fails', async () => {
    postMessageBehavior = () => {
      throw new Error('Message sending failed');
    };

    const { executeCsvAction } = await loadClient();

    const result = await executeCsvAction({
      type: 'parse',
      rawText: LARGE_CSV,
    });

    expect(getLatestWorker()?.postMessage).toHaveBeenCalledTimes(1);
    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toContain('could not be sent');
    }
  });

  it('resolves pending requests when the worker crashes', async () => {
    const { executeCsvAction } = await loadClient();

    const requestPromise = executeCsvAction({
      type: 'parse',
      rawText: LARGE_CSV,
    });

    const worker = getLatestWorker();

    expect(worker?.postMessage).toHaveBeenCalledTimes(1);

    worker?.onerror?.({
      message: 'Simulated worker crash',
    } as ErrorEvent);

    const result = await requestPromise;

    expect(result.ok).toBe(false);
    expect(worker?.terminate).toHaveBeenCalledTimes(1);

    if (!result.ok) {
      expect(result.error).toBe('Simulated worker crash');
    }
  });

  it('terminates an unresponsive worker after the request timeout', async () => {
    vi.useFakeTimers();

    const { executeCsvAction } = await loadClient();

    const requestPromise = executeCsvAction({
      type: 'parse',
      rawText: LARGE_CSV,
    });

    const worker = getLatestWorker();

    expect(worker?.postMessage).toHaveBeenCalledTimes(1);
    expect(worker?.terminate).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(WORKER_TIMEOUT_MS);

    const result = await requestPromise;

    expect(result.ok).toBe(false);
    expect(worker?.terminate).toHaveBeenCalledTimes(1);

    if (!result.ok) {
      expect(result.error).toContain('120 seconds');
    }
  });

  it('rejects concurrent requests and times out the active request', async () => {
    vi.useFakeTimers();

    const { executeCsvAction } = await loadClient();

    const firstRequest = executeCsvAction({
      type: 'parse',
      rawText: LARGE_CSV,
    });

    const secondRequest = executeCsvAction({
      type: 'parse',
      rawText: LARGE_CSV,
    });

    const worker = getLatestWorker();

    // Only the first request should reach the worker.
    expect(worker?.postMessage).toHaveBeenCalledTimes(1);

    const secondResult = await secondRequest;

    expect(secondResult.ok).toBe(false);
    if (!secondResult.ok) {
      expect(secondResult.error).toContain(
        'Another CSV operation is already running',
      );
    }

    await vi.advanceTimersByTimeAsync(WORKER_TIMEOUT_MS);

    const firstResult = await firstRequest;

    expect(firstResult.ok).toBe(false);
    if (!firstResult.ok) {
      expect(firstResult.error).toContain('120 seconds');
    }

    expect(worker?.terminate).toHaveBeenCalledTimes(1);
  });

  it('creates a fresh worker after a timeout', async () => {
    vi.useFakeTimers();

    const { executeCsvAction } = await loadClient();

    const firstRequest = executeCsvAction({
      type: 'parse',
      rawText: LARGE_CSV,
    });

    const failedWorker = getLatestWorker();

    await vi.advanceTimersByTimeAsync(WORKER_TIMEOUT_MS);

    const firstResult = await firstRequest;

    expect(firstResult.ok).toBe(false);
    expect(failedWorker?.terminate).toHaveBeenCalledTimes(1);

    postMessageBehavior = (request) => {
      getLatestWorker()?.onmessage?.({
        data: {
          id: request.id,
          result: { ok: true, data: 'recovered' },
        },
      } as MessageEvent<CsvWorkerResponse>);
    };

    const secondResult = await executeCsvAction<string>({
      type: 'parse',
      rawText: LARGE_CSV,
    });

    const recoveredWorker = getLatestWorker();

    expect(mockWorkers).toHaveLength(2);
    expect(recoveredWorker).not.toBe(failedWorker);
    expect(secondResult).toEqual({ ok: true, data: 'recovered' });
  });
});
