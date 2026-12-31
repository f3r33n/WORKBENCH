
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  JsonWorkerRequest,
  JsonWorkerResponse,
} from '../../src/workers/jsonDispatch';

let mockWorkers: MockWorker[] = [];

let postMessageBehavior:
  | ((request: JsonWorkerRequest) => void)
  | undefined;

class MockWorker {
  onmessage: ((event: MessageEvent<JsonWorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;

  postMessage = vi.fn<(request: JsonWorkerRequest) => void>((request) => {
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

const LARGE_JSON = `{"data":"${'a'.repeat(256 * 1024 + 1)}"}`;
const WORKER_TIMEOUT_MS = 120_000;

async function loadClient() {
  vi.resetModules();
  return import('../../src/workers/jsonWorkerClient');
}

describe('JSON Worker Client', () => {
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

  it('sends large JSON requests to the worker and resolves its response', async () => {
    postMessageBehavior = (request) => {
      getLatestWorker()?.onmessage?.({
        data: {
          id: request.id,
          result: { ok: true, data: 'processed' },
        },
      } as MessageEvent<JsonWorkerResponse>);
    };

    const { executeJsonAction } = await loadClient();

    const result = await executeJsonAction<string>({
      type: 'format',
      rawText: LARGE_JSON,
      indentation: '2-spaces',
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

    const { executeJsonAction } = await loadClient();

    const result = await executeJsonAction({
      type: 'format',
      rawText: LARGE_JSON,
      indentation: '2-spaces',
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

    const { executeJsonAction } = await loadClient();

    const result = await executeJsonAction({
      type: 'format',
      rawText: LARGE_JSON,
      indentation: '2-spaces',
    });

    expect(getLatestWorker()?.postMessage).toHaveBeenCalledTimes(1);
    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error).toContain('could not be sent');
    }
  });

  it('resolves pending requests when the worker crashes', async () => {
    const { executeJsonAction } = await loadClient();

    const requestPromise = executeJsonAction({
      type: 'format',
      rawText: LARGE_JSON,
      indentation: '2-spaces',
    });

    const worker = getLatestWorker();

    expect(worker?.postMessage).toHaveBeenCalledTimes(1);

    worker?.onerror?.({
      message: 'Simulated JSON worker crash',
    } as ErrorEvent);

    const result = await requestPromise;

    expect(result.ok).toBe(false);
    expect(worker?.terminate).toHaveBeenCalledTimes(1);

    if (!result.ok) {
      expect(result.error).toBe('Simulated JSON worker crash');
    }
  });

  it('terminates an unresponsive worker after the request timeout', async () => {
    vi.useFakeTimers();

    const { executeJsonAction } = await loadClient();

    const requestPromise = executeJsonAction({
      type: 'format',
      rawText: LARGE_JSON,
      indentation: '2-spaces',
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

  it('resolves all pending requests when their shared worker times out', async () => {
    vi.useFakeTimers();

    const { executeJsonAction } = await loadClient();

    const firstRequest = executeJsonAction({
      type: 'format',
      rawText: LARGE_JSON,
      indentation: '2-spaces',
    });

    const secondRequest = executeJsonAction({
      type: 'format',
      rawText: LARGE_JSON,
      indentation: '2-spaces',
    });

    const worker = getLatestWorker();

    expect(worker?.postMessage).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(WORKER_TIMEOUT_MS);

    const [firstResult, secondResult] = await Promise.all([
      firstRequest,
      secondRequest,
    ]);

    expect(firstResult.ok).toBe(false);
    expect(secondResult.ok).toBe(false);
    expect(worker?.terminate).toHaveBeenCalledTimes(1);
  });

  it('creates a fresh worker after a timeout', async () => {
    vi.useFakeTimers();

    const { executeJsonAction } = await loadClient();

    const firstRequest = executeJsonAction({
      type: 'format',
      rawText: LARGE_JSON,
      indentation: '2-spaces',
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
      } as MessageEvent<JsonWorkerResponse>);
    };

    const secondResult = await executeJsonAction<string>({
      type: 'format',
      rawText: LARGE_JSON,
      indentation: '2-spaces',
    });

    const recoveredWorker = getLatestWorker();

    expect(mockWorkers).toHaveLength(2);
    expect(recoveredWorker).not.toBe(failedWorker);
    expect(secondResult).toEqual({ ok: true, data: 'recovered' });
  });
});
