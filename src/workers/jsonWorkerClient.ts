
import { WORKER_THRESHOLD_BYTES } from '../core/common/fileGuards';
import type { OperationResult } from '../core/common/types';
import {
  dispatchJsonWorkerAction,
  type JsonWorkerAction,
  type JsonWorkerRequest,
  type JsonWorkerResponse,
} from './jsonDispatch';

// Adaptive Main-Thread / Web Worker JSON Execution Client

let workerInstance: Worker | null = null;
let requestSeq = 1;
let workerIdleTimer: ReturnType<typeof setTimeout> | null = null;

const WORKER_REQUEST_TIMEOUT_MS = 120_000;
const WORKER_IDLE_TIMEOUT_MS = 30_000;


const pendingRequests = new Map<
  number,
  {
    worker: Worker;
    timeout: ReturnType<typeof setTimeout>;
    resolve: (value: OperationResult<unknown>) => void;
  }
>();

function clearWorkerIdleTimer(): void {
  if (workerIdleTimer !== null) {
    clearTimeout(workerIdleTimer);
    workerIdleTimer = null;
  }
}

function hasPendingRequests(worker: Worker): boolean {
  for (const pending of pendingRequests.values()) {
    if (pending.worker === worker) {
      return true;
    }
  }

  return false;
}

function scheduleWorkerIdleTermination(worker: Worker): void {
  if (workerInstance !== worker || hasPendingRequests(worker)) {
    return;
  }

  clearWorkerIdleTimer();

  workerIdleTimer = setTimeout(() => {
    workerIdleTimer = null;

    if (workerInstance !== worker || hasPendingRequests(worker)) {
      return;
    }

    worker.terminate();

    if (workerInstance === worker) {
      workerInstance = null;
    }
  }, WORKER_IDLE_TIMEOUT_MS);
}

function failWorker(worker: Worker, message: string): void {
  for (const [id, pending] of pendingRequests.entries()) {
    if (pending.worker !== worker) {
      continue;
    }

    clearTimeout(pending.timeout);
    pendingRequests.delete(id);
    pending.resolve({ ok: false, error: message });
  }

  if (workerInstance === worker) {
    clearWorkerIdleTimer();
    workerInstance = null;
  }

  worker.terminate();
}

function getJsonWorker(): Worker | null {
  if (typeof Worker === 'undefined') {
    return null;
  }

  if (workerInstance) {
    clearWorkerIdleTimer();
    return workerInstance;
  }

  try {
    const worker = new Worker(
      new URL('./json.worker.ts', import.meta.url),
      { type: 'module' },
    );

    worker.onmessage = (event: MessageEvent<JsonWorkerResponse>) => {
      const response = event.data;

      if (
        !response ||
        !Number.isSafeInteger(response.id) ||
        !response.result ||
        typeof response.result !== 'object' ||
        typeof response.result.ok !== 'boolean'
      ) {
        failWorker(
          worker,
          'The JSON background worker returned an invalid response. Please retry the operation.',
        );
        return;
      }

      const { id, result } = response;
      const pending = pendingRequests.get(id);

      if (!pending || pending.worker !== worker) {
        return;
      }

      clearTimeout(pending.timeout);
      pendingRequests.delete(id);
      pending.resolve(result);

      scheduleWorkerIdleTermination(worker);
    };

    worker.onerror = (event) => {
      const message =
        event.message || 'JSON background worker encountered an error.';

      failWorker(worker, message);
    };

    worker.onmessageerror = () => {
      failWorker(
        worker,
        'The JSON background worker could not read its response. Please retry with a smaller dataset.',
      );
    };

    workerInstance = worker;
    return worker;
  } catch {
    workerInstance = null;
    return null;
  }
}

/**
 * Counts UTF-8 bytes without allocating a TextEncoder output buffer.
 * Stops once the worker threshold is reached because the exact larger
 * size is not needed for the execution decision.
 */
function addUtf8BytesUntilThreshold(
  text: string,
  currentBytes: number,
): number {
  let bytes = currentBytes;

  for (let i = 0; i < text.length && bytes < WORKER_THRESHOLD_BYTES; i += 1) {
    const code = text.charCodeAt(i);

    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      const nextCode = text.charCodeAt(i + 1);

      if (nextCode >= 0xdc00 && nextCode <= 0xdfff) {
        bytes += 4;
        i += 1;
      } else {
        // An unpaired surrogate is encoded as the replacement character.
        bytes += 3;
      }
    } else {
      // Includes ordinary three-byte characters and unpaired low surrogates.
      bytes += 3;
    }
  }

  return Math.min(bytes, WORKER_THRESHOLD_BYTES);
}

function isLargePayload(action: JsonWorkerAction): boolean {
  let estimatedBytes = 0;

  switch (action.type) {
    case 'compare':
      estimatedBytes = addUtf8BytesUntilThreshold(
        action.rawLeft,
        estimatedBytes,
      );
      estimatedBytes = addUtf8BytesUntilThreshold(
        action.rawRight,
        estimatedBytes,
      );
      break;

    case 'jsonPath':
      estimatedBytes = addUtf8BytesUntilThreshold(
        action.rawText,
        estimatedBytes,
      );
      estimatedBytes = addUtf8BytesUntilThreshold(
        action.expression,
        estimatedBytes,
      );
      break;

    case 'jsonSchema':
      estimatedBytes = addUtf8BytesUntilThreshold(
        action.rawText,
        estimatedBytes,
      );
      estimatedBytes = addUtf8BytesUntilThreshold(
        action.rawSchema,
        estimatedBytes,
      );
      break;

    default:
      estimatedBytes = addUtf8BytesUntilThreshold(
        action.rawText,
        estimatedBytes,
      );
      break;
  }

  return estimatedBytes >= WORKER_THRESHOLD_BYTES;
}

export async function executeJsonAction<T>(
  action: JsonWorkerAction,
): Promise<OperationResult<T>> {
  // Small inputs remain on the main thread.
  // The dispatcher is asynchronous in its API, but synchronous operations
  // can still occupy the main thread while they execute.
  if (!isLargePayload(action)) {
    return (await dispatchJsonWorkerAction(action)) as OperationResult<T>;
  }



  const worker = getJsonWorker();

  if (!worker) {
    return {
      ok: false,
      error:
        'This dataset is too large for main-thread processing, and the background worker could not be started. Please reload the extension and try again.',
    };
  }

  const id = requestSeq++;
  const payload: JsonWorkerRequest = { id, action };

  return new Promise<OperationResult<T>>((resolve) => {
    const timeout = setTimeout(() => {
      failWorker(
        worker,
        'The JSON background worker did not respond within 120 seconds. It was restarted. Please try again with a smaller dataset.',
      );
    }, WORKER_REQUEST_TIMEOUT_MS);

    pendingRequests.set(id, {
      worker,
      timeout,
      resolve: (result) => resolve(result as OperationResult<T>),
    });

    try {
      worker.postMessage(payload);
    } catch {
      clearTimeout(timeout);
      pendingRequests.delete(id);

      resolve({
        ok: false,
        error:
          'The JSON dataset could not be sent to the background worker. Please try a smaller dataset.',
      });

      scheduleWorkerIdleTermination(worker);
    }
  });
}
