
import { WORKER_THRESHOLD_BYTES } from '../core/common/fileGuards';
import type { OperationResult } from '../core/common/types';
import type {
  TextWorkerAction,
  TextWorkerRequest,
  TextWorkerResponse,
} from './textDispatch';

// Adaptive Shared Text Worker Client

const WORKER_REQUEST_TIMEOUT_MS = 120_000;

let sharedWorker: Worker | null = null;
let sharedSeq = 1;

const pendingShared = new Map<
  number,
  {
    worker: Worker;
    timeout: ReturnType<typeof setTimeout>;
    resolve: (value: OperationResult<unknown>) => void;
  }
>();

function failSharedWorker(worker: Worker, message: string): void {
  for (const [id, pending] of pendingShared.entries()) {
    if (pending.worker !== worker) {
      continue;
    }

    clearTimeout(pending.timeout);
    pendingShared.delete(id);
    pending.resolve({ ok: false, error: message });
  }

  worker.terminate();

  if (sharedWorker === worker) {
    sharedWorker = null;
  }
}

function getSharedTextWorker(): Worker | null {
  if (typeof Worker === 'undefined') {
    return null;
  }

  if (!sharedWorker) {
    try {
      const worker = new Worker(
        new URL('./text.worker.ts', import.meta.url),
        { type: 'module' },
      );

      worker.onmessage = (event: MessageEvent<TextWorkerResponse>) => {
        const { id, result } = event.data;
        const pending = pendingShared.get(id);

        if (!pending || pending.worker !== worker) {
          return;
        }

        clearTimeout(pending.timeout);
        pendingShared.delete(id);
        pending.resolve(result);
      };

      worker.onerror = (event) => {
        const message =
          event.message || 'Text background worker encountered an error.';

        failSharedWorker(worker, message);
      };

      sharedWorker = worker;
    } catch {
      sharedWorker = null;
      return null;
    }
  }

  return sharedWorker;
}

function estimateTextPayloadBytes(action: TextWorkerAction): number {
  switch (action.type) {
    case 'diff':
      return action.originalText.length + action.modifiedText.length;

    case 'regex':
      return action.options.testText.length;

    default:
      return action.rawText.length;
  }
}

export async function executeTextAction<T>(
  action: TextWorkerAction,
): Promise<OperationResult<T>> {
  const estimated = estimateTextPayloadBytes(action);

  // Small inputs use the main thread, loading the dispatcher only when needed.
  if (estimated < WORKER_THRESHOLD_BYTES) {
    const { dispatchTextWorkerAction } = await import('./textDispatch');

    return dispatchTextWorkerAction(action) as OperationResult<T>;
  }

  // Large inputs must use a worker to avoid blocking the sidebar.
  const worker = getSharedTextWorker();

  if (!worker) {
    return {
      ok: false,
      error:
        'This dataset is too large for main-thread processing, and the background worker could not be started. Please reload the extension and try again.',
    };
  }

  const id = sharedSeq++;
  const payload: TextWorkerRequest = { id, action };

  return new Promise<OperationResult<T>>((resolve) => {
    const timeout = setTimeout(() => {
      failSharedWorker(
        worker,
        'The text background worker did not respond within 120 seconds. It was restarted. Please try again with a smaller dataset.',
      );
    }, WORKER_REQUEST_TIMEOUT_MS);

    pendingShared.set(id, {
      worker,
      timeout,
      resolve: (result) => resolve(result as OperationResult<T>),
    });

    try {
      worker.postMessage(payload);
    } catch {
      clearTimeout(timeout);
      pendingShared.delete(id);

      resolve({
        ok: false,
        error:
          'The text dataset could not be sent to the background worker. Please try a smaller dataset.',
      });
    }
  });
}
