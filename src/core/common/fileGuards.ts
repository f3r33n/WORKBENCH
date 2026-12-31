// File Size Guardrails and Formatting Helpers

export const MAX_CSV_FILE_BYTES = 25 * 1024 * 1024; // 25 MB safe browser-memory ceiling
export const MAX_JSON_FILE_BYTES = 25 * 1024 * 1024; // 25 MB safe browser-memory ceiling
export const MAX_TEXT_FILE_BYTES = 15 * 1024 * 1024; // 15 MB safe browser-memory ceiling
export const WORKER_THRESHOLD_BYTES = 256 * 1024; // 256 KB threshold for worker offload

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validateTextFileSize(
  sizeBytes: number,
  maxBytes = MAX_CSV_FILE_BYTES,
): { ok: true } | { ok: false; error: string } {
  if (sizeBytes === 0) {
    return { ok: false, error: 'The selected file is empty (0 bytes).' };
  }
  if (sizeBytes > maxBytes) {
    return {
      ok: false,
      error: `File size (${formatBytes(sizeBytes)}) exceeds the ${formatBytes(maxBytes)} safety limit for local browser processing.`,
    };
  }
  return { ok: true };
}

export function validateCsvFileSize(sizeBytes: number): { ok: true } | { ok: false; error: string } {
  return validateTextFileSize(sizeBytes, MAX_CSV_FILE_BYTES);
}

export function validateJsonFileSize(sizeBytes: number): { ok: true } | { ok: false; error: string } {
  return validateTextFileSize(sizeBytes, MAX_JSON_FILE_BYTES);
}

export function validatePlainTextFileSize(
  sizeBytes: number,
): { ok: true } | { ok: false; error: string } {
  return validateTextFileSize(sizeBytes, MAX_TEXT_FILE_BYTES);
}
