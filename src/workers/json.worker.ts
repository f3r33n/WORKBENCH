
import {
  dispatchJsonWorkerAction,
  type JsonWorkerRequest,
  type JsonWorkerResponse,
} from './jsonDispatch';

// Web Worker for Large JSON Operations

self.onmessage = async (event: MessageEvent<JsonWorkerRequest>) => {
  const request = event.data;

  if (
    !request ||
    !Number.isSafeInteger(request.id) ||
    !request.action ||
    typeof request.action !== 'object' ||
    typeof request.action.type !== 'string'
  ) {
    return;
  }

  const { id, action } = request;

  try {
    const result = await dispatchJsonWorkerAction(action);

    const response: JsonWorkerResponse = { id, result };
    self.postMessage(response);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Unexpected JSON worker error.';

    const response: JsonWorkerResponse = {
      id,
      result: { ok: false, error: message },
    };

    self.postMessage(response);
  }
};
