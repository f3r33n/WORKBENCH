import {
  dispatchTextWorkerAction,
  type TextWorkerRequest,
  type TextWorkerResponse,
} from './textDispatch';

// Web Worker for Heavy Text Operations & Timeout-Protected Regex Execution

self.onmessage = (event: MessageEvent<TextWorkerRequest>) => {
  const { id, action } = event.data;
  try {
    const result = dispatchTextWorkerAction(action);
    const response: TextWorkerResponse = { id, result };
    self.postMessage(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected text worker error.';
    const response: TextWorkerResponse = {
      id,
      result: { ok: false, error: message },
    };
    self.postMessage(response);
  }
};
