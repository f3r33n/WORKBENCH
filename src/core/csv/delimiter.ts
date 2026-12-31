import type { OperationResult } from '../common/types';
import { getDelimiterLabel, parseCsvText, scoreDelimiterCandidates } from './parser';
import type { DelimiterDetectionResult } from './types';

// CSV Delimiter Detection

export function detectCsvDelimiter(
  rawText: string,
  overrideDelimiter?: string,
): OperationResult<DelimiterDetectionResult> {
  if (typeof rawText !== 'string' || rawText.trim() === '') {
    return { ok: false, error: 'Provide CSV text or upload a file to detect its delimiter.' };
  }

  const candidates = scoreDelimiterCandidates(rawText);
  const top = candidates[0];
  const runnerUp = candidates[1];

  const autoDelimiter = top && top.score > 1 ? top.delimiter : ',';
  const activeDelimiter =
    overrideDelimiter && overrideDelimiter !== 'auto' ? overrideDelimiter : autoDelimiter;

  let confidence: 'high' | 'medium' | 'low' = 'low';
  if (top && top.columnsDetected > 1) {
    if (!runnerUp || top.score - runnerUp.score >= 25) {
      confidence = 'high';
    } else if (top.score > runnerUp.score) {
      confidence = 'medium';
    }
  }

  const parsed = parseCsvText(rawText, { delimiter: activeDelimiter, hasHeaderRow: true });
  if (!parsed.ok) {
    return parsed;
  }

  return {
    ok: true,
    data: {
      detectedDelimiter: activeDelimiter,
      label: getDelimiterLabel(activeDelimiter),
      confidence,
      candidates,
      previewTable: parsed.data,
    },
  };
}
