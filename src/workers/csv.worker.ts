import {
  dispatchCsvWorkerAction,
  type CsvWorkerRequest,
  type CsvWorkerResponse,
} from './csvDispatch';

// Web Worker for Heavy CSV Operations

self.onmessage = (event: MessageEvent<CsvWorkerRequest>) => {
  const { id, action } = event.data;
  try {
    const result = dispatchCsvWorkerAction(action);
    const response: CsvWorkerResponse = { id, result };
    self.postMessage(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected CSV worker error.';
    const response: CsvWorkerResponse = {
      id,
      result: { ok: false, error: message },
    };
    self.postMessage(response);
  }
};
