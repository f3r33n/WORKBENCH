
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CsvTable } from '../../core/csv';
import { parseCsvAdaptive } from '../../workers/csvWorkerClient';

// Shared Hook for CSV Input State & Adaptive Parsing

const CSV_PARSE_DEBOUNCE_MS = 300;

export interface CsvInputState {
  rawText: string;
  fileName: string | null;
  delimiter: string;
  hasHeaderRow: boolean;
  parsedTable: CsvTable | null;
  parseError: string | null;
  parseErrorDetails: string[] | undefined;
  isParsing: boolean;
  setInputText: (nextText: string, nextFileName?: string | null) => void;
  setDelimiter: (nextDelimiter: string) => void;
  setHasHeaderRow: (hasHeader: boolean) => void;
  reset: () => void;
}

interface CsvParseState {
  rawText: string;
  delimiter: string;
  hasHeaderRow: boolean;
  table: CsvTable | null;
  error: string | null;
  details: string[] | undefined;
}

export function useCsvInputState(): CsvInputState {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [delimiter, setDelimiterState] = useState('auto');
  const [hasHeaderRow, setHasHeaderRowState] = useState(true);
  const [parseState, setParseState] = useState<CsvParseState | null>(null);

  const parseRequestId = useRef(0);

  const hasContent = /\S/.test(rawText);

  useEffect(() => {
    if (!hasContent) {
      return;
    }

    const requestId = ++parseRequestId.current;
    let cancelled = false;

    const isCurrentRequest = () =>
      !cancelled && requestId === parseRequestId.current;

    const timer = setTimeout(() => {
      void parseCsvAdaptive(rawText, {
        delimiter,
        hasHeaderRow,
      })
        .then((result) => {
          if (!isCurrentRequest()) return;

          if (result.ok) {
            setParseState({
              rawText,
              delimiter,
              hasHeaderRow,
              table: result.data,
              error: null,
              details: undefined,
            });
          } else {
            setParseState({
              rawText,
              delimiter,
              hasHeaderRow,
              table: null,
              error: result.error,
              details: result.details,
            });
          }
        })
        .catch((error: unknown) => {
          if (!isCurrentRequest()) return;

          const message =
            error instanceof Error
              ? error.message
              : 'An unexpected error occurred while parsing the CSV.';

          setParseState({
            rawText,
            delimiter,
            hasHeaderRow,
            table: null,
            error: `CSV parsing failed: ${message}`,
            details: undefined,
          });
        });
    }, CSV_PARSE_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hasContent, rawText, delimiter, hasHeaderRow]);

  const setInputText = useCallback(
    (nextText: string, nextFileName?: string | null) => {
      if (nextText !== rawText) {
        parseRequestId.current += 1;
        setParseState(null);
        setRawText(nextText);
      }

      if (nextFileName !== undefined) {
        setFileName(nextFileName);
      }
    },
    [rawText],
  );

  const setDelimiter = useCallback(
    (nextDelimiter: string) => {
      if (nextDelimiter === delimiter) return;

      parseRequestId.current += 1;
      setParseState(null);
      setDelimiterState(nextDelimiter);
    },
    [delimiter],
  );

  const setHasHeaderRow = useCallback(
    (nextHasHeaderRow: boolean) => {
      if (nextHasHeaderRow === hasHeaderRow) return;

      parseRequestId.current += 1;
      setParseState(null);
      setHasHeaderRowState(nextHasHeaderRow);
    },
    [hasHeaderRow],
  );

  const reset = useCallback(() => {
    parseRequestId.current += 1;

    setRawText('');
    setFileName(null);
    setDelimiterState('auto');
    setHasHeaderRowState(true);
    setParseState(null);
  }, []);

  const matched =
    hasContent &&
    parseState !== null &&
    parseState.rawText === rawText &&
    parseState.delimiter === delimiter &&
    parseState.hasHeaderRow === hasHeaderRow;

  return {
    rawText,
    fileName,
    delimiter,
    hasHeaderRow,
    parsedTable: matched ? parseState.table : null,
    parseError: matched ? parseState.error : null,
    parseErrorDetails: matched ? parseState.details : undefined,
    isParsing: hasContent && !matched,
    setInputText,
    setDelimiter,
    setHasHeaderRow,
    reset,
  };
}
