
import type { OperationResult } from '../core/common/types';
import type { RegexTestOptions, RegexTestResult } from '../core/text';

// Dedicated Regex Worker Client

export const DEFAULT_REGEX_TIMEOUT_MS = 1500;

export interface WorkerLike {
  onmessage: ((event: MessageEvent<{
    id: number;
    result: OperationResult<unknown>;
  }>) => void) | null;
  onerror: ((event: ErrorEvent | { message?: string }) => void) | null;
  postMessage: (message: {
    id: number;
    action: { type: 'regex'; options: RegexTestOptions };
  }) => void;
  terminate: () => void;
}

export type RegexExecutionResult =
  | { ok: true; data: RegexTestResult }
  | { ok: false; error: string; timedOut: boolean };

function createDedicatedTextWorker(): WorkerLike | null {
  if (typeof Worker === 'undefined') {
    return null;
  }

  try {
    return new Worker(
      new URL('./text.worker.ts', import.meta.url),
      { type: 'module' },
    ) as unknown as WorkerLike;
  } catch {
    return null;
  }
}

/**
 * Executes regex matching inside an isolated Web Worker.
 * A hard timeout protects the sidebar against catastrophic backtracking.
 */
export async function executeRegexWithTimeout(
  options: RegexTestOptions,
  timeoutMs = DEFAULT_REGEX_TIMEOUT_MS,
  workerFactory: () => WorkerLike | null = createDedicatedTextWorker,
): Promise<RegexExecutionResult> {
  let worker: WorkerLike | null;

  try {
    worker = workerFactory();
  } catch {
    worker = null;
  }

  if (!worker) {
    return {
      ok: false,
      timedOut: false,
      error:
        'The regex background worker could not be started. Please reload the extension and try again.',
    };
  }

  return new Promise<RegexExecutionResult>((resolve) => {
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;

      settled = true;
      worker.terminate();

      resolve({
        ok: false,
        timedOut: true,
        error: `Regex matching exceeded the ${(timeoutMs / 1000).toFixed(1)}s time limit (possible catastrophic backtracking). Note: this timeout does not necessarily mean the regex syntax is invalid.`,
      });
    }, timeoutMs);

    worker.onmessage = (event) => {
      if (settled) return;

      settled = true;
      clearTimeout(timer);
      worker.terminate();

      const result = event.data.result as OperationResult<RegexTestResult>;

      if (result.ok) {
        resolve({ ok: true, data: result.data });
      } else {
        resolve({
          ok: false,
          error: result.error,
          timedOut: false,
        });
      }
    };

    worker.onerror = (event) => {
      if (settled) return;

      settled = true;
      clearTimeout(timer);
      worker.terminate();

      resolve({
        ok: false,
        timedOut: false,
        error: event.message || 'Regex worker failed unexpectedly.',
      });
    };

    try {
      worker.postMessage({
        id: 1,
        action: { type: 'regex', options },
      });
    } catch {
      if (settled) return;

      settled = true;
      clearTimeout(timer);
      worker.terminate();

      resolve({
        ok: false,
        timedOut: false,
        error: 'The regex request could not be sent to the background worker.',
      });
    }
  });
}
