
import { WORKER_THRESHOLD_BYTES } from '../core/common/fileGuards';
import type { OperationResult } from '../core/common/types';
import type { CsvParseOptions, CsvTable } from '../core/csv';
import {
  dispatchCsvWorkerAction,
  type CsvWorkerAction,
  type CsvWorkerRequest,
  type CsvWorkerResponse,
} from './csvDispatch';

const WORKER_REQUEST_TIMEOUT_MS = 120_000;
const WORKER_IDLE_TERMINATION_MS = 30_000;

let workerInstance: Worker | null = null;
let workerIdleTimer: ReturnType<typeof setTimeout> | null = null;
let requestSeq = 1;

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

function scheduleWorkerTermination(worker: Worker): void {
  clearWorkerIdleTimer();

  if (workerInstance !== worker || pendingRequests.size > 0) {
    return;
  }

  workerIdleTimer = setTimeout(() => {
    workerIdleTimer = null;

    if (workerInstance !== worker || pendingRequests.size > 0) {
      return;
    }

    worker.terminate();
    workerInstance = null;
  }, WORKER_IDLE_TERMINATION_MS);
}

function failWorker(worker: Worker, message: string): void {
  for (const [id, pending] of pendingRequests.entries()) {
    if (pending.worker !== worker) continue;

    clearTimeout(pending.timeout);
    pendingRequests.delete(id);
    pending.resolve({ ok: false, error: message });
  }

  worker.terminate();

  if (workerInstance === worker) {
    clearWorkerIdleTimer();
    workerInstance = null;
  }
}

/**
 * JavaScript strings are commonly represented using UTF-16.
 * This is a baseline estimate, not an exact memory measurement.
 */
function estimateStringBytes(value: string): number {
  return value.length * 2;
}

/**
 * Estimates table payload size using a small, distributed row sample.
 *
 * This avoids scanning every cell on the main thread before deciding
 * whether an operation should run inside a worker.
 */
function estimateTableBytes(table: CsvTable): number {
  const rowCount = table.rows.length;

  let estimatedBytes = 64;

  for (const header of table.headers) {
    estimatedBytes += 16 + estimateStringBytes(header);
  }

  if (rowCount === 0) {
    return estimatedBytes;
  }

  const sampleCount = Math.min(rowCount, 8);

  let sampledCellCount = 0;
  let sampledCellBytes = 0;
  let sampledMaxColumns = 0;

  for (let i = 0; i < sampleCount; i++) {
    const rowIndex =
      sampleCount === 1
        ? 0
        : Math.floor((i * (rowCount - 1)) / (sampleCount - 1));

    const row = table.rows[rowIndex];

    if (!row) continue;

    sampledMaxColumns = Math.max(sampledMaxColumns, row.length);

    // Limit inspection to 64 cells per sampled row.
    const cellsToSample = Math.min(row.length, 64);

    for (let j = 0; j < cellsToSample; j++) {
      const cell = row[j];

      sampledCellBytes += 16 + estimateStringBytes(cell ?? '');
      sampledCellCount++;
    }
  }

  const averageCellBytes =
    sampledCellCount > 0
      ? Math.max(32, sampledCellBytes / sampledCellCount)
      : 32;

  const estimatedColumns = Math.max(
    table.headers.length,
    sampledMaxColumns,
  );

  const estimatedRowBytes =
    24 + estimatedColumns * averageCellBytes;

  estimatedBytes += rowCount * estimatedRowBytes;

  return estimatedBytes;
}

/**
 * Estimates the payload size without creating copies of table data.
 * Estimates are deliberately approximate.
 */
function estimatePayloadBytes(action: CsvWorkerAction): number {
  switch (action.type) {
    case 'parse':
    case 'detectDelimiter':
      return estimateStringBytes(action.rawText);

    case 'jsonToCsv':
      return estimateStringBytes(action.rawJson);

    case 'compare':
    case 'join':
      return (
        estimateTableBytes(action.left) +
        estimateTableBytes(action.right)
      );

    default:
      return estimateTableBytes(action.table);
  }
}

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined') {
    return null;
  }

  if (workerInstance) {
    clearWorkerIdleTimer();
    return workerInstance;
  }

  try {
    const worker = new Worker(
      new URL('./csv.worker.ts', import.meta.url),
      { type: 'module' },
    );

    worker.onmessage = (event: MessageEvent<CsvWorkerResponse>) => {
      const response = event.data;

      if (
        !response ||
        typeof response.id !== 'number' ||
        !response.result
      ) {
        failWorker(worker, 'The CSV background worker returned an invalid response.');
        return;
      }

      const pending = pendingRequests.get(response.id);

      if (!pending || pending.worker !== worker) {
        return;
      }

      clearTimeout(pending.timeout);
      pendingRequests.delete(response.id);
      pending.resolve(response.result);

      scheduleWorkerTermination(worker);
    };

    worker.onerror = (event) => {
      failWorker(
        worker,
        event.message || 'CSV background worker encountered an error.',
      );
    };

    worker.onmessageerror = () => {
      failWorker(
        worker,
        'The CSV background worker returned data that could not be read. Please retry the operation.',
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
 * Runs small inputs synchronously and offloads larger inputs to a worker.
 *
 * Only one CSV operation is allowed at a time through this client.
 * This prevents multiple large structured-clone payloads from being
 * transferred simultaneously.
 */
export async function executeCsvAction<T>(
  action: CsvWorkerAction,
): Promise<OperationResult<T>> {
  if (pendingRequests.size > 0) {
    return {
      ok: false,
      error:
        'Another CSV operation is already running. Please wait for it to finish before starting another.',
    };
  }

  let estimatedBytes: number;

  try {
    estimatedBytes = estimatePayloadBytes(action);
  } catch {
    return {
      ok: false,
      error: 'Unable to estimate the CSV operation size.',
    };
  }

  if (estimatedBytes < WORKER_THRESHOLD_BYTES) {
    try {
      return dispatchCsvWorkerAction(action) as OperationResult<T>;
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : 'An unexpected error occurred during CSV processing.',
      };
    }
  }

  const worker = getWorker();

  if (!worker) {
    return {
      ok: false,
      error:
        'This dataset is too large for main-thread processing, and the background worker could not be started. Please reload the extension and try again.',
    };
  }

  const id = requestSeq++;
  const payload: CsvWorkerRequest = { id, action };

  return new Promise<OperationResult<T>>((resolve) => {
    const timeout = setTimeout(() => {
      failWorker(
        worker,
        'The CSV background worker did not respond within 120 seconds. It was restarted. Please try again with a smaller dataset.',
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
          'The CSV dataset could not be sent to the background worker. Please try a smaller dataset.',
      });

      scheduleWorkerTermination(worker);
    }
  });
}

export async function parseCsvAdaptive(
  rawText: string,
  options?: CsvParseOptions,
): Promise<OperationResult<CsvTable>> {
  return executeCsvAction<CsvTable>({
    type: 'parse',
    rawText,
    options,
  });
}
