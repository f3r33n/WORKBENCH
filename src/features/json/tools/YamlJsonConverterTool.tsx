
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Eraser,
  FileUp,
  Loader2,
  Info,
  Play,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type {
  JsonYamlConvertResult,
  JsonYamlDirection,
} from '../../../core/json';
import {
  formatBytes,
  MAX_JSON_FILE_BYTES,
  validateJsonFileSize,
} from '../../../core/common/fileGuards';
import { readFileAsText } from '../../../core/common/browserIO';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { CodeOutputPanel } from '../../../components/tool-shell/CodeOutputPanel';
import { executeJsonAction } from '../../../workers/jsonWorkerClient';

const DEFAULT_DIRECTION: JsonYamlDirection = 'yaml-to-json';

function getInputSizeError(): string {
  return `Input exceeds the ${formatBytes(MAX_JSON_FILE_BYTES)} safety limit for local processing.`;
}

/**
 * Counts UTF-8 bytes without allocating a TextEncoder buffer.
 * Stops once the configured limit is exceeded.
 */
function exceedsInputLimit(text: string): boolean {
  let bytes = 0;

  for (let i = 0; i < text.length; i += 1) {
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
        bytes += 3;
      }
    } else {
      bytes += 3;
    }

    if (bytes > MAX_JSON_FILE_BYTES) {
      return true;
    }
  }

  return false;
}

export function YamlJsonConverterTool() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const conversionSequenceRef = useRef(0);
  const uploadSequenceRef = useRef(0);
  const isMountedRef = useRef(true);
  const isRunningRef = useRef(false);
  const isReadingFileRef = useRef(false);

  const [direction, setDirection] =
    useState<JsonYamlDirection>(DEFAULT_DIRECTION);
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<JsonYamlConvertResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isReadingFile, setIsReadingFile] = useState(false);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      conversionSequenceRef.current += 1;
      uploadSequenceRef.current += 1;
    };
  }, []);

  const isYamlToJson = direction === 'yaml-to-json';
  const sourceFormat = isYamlToJson ? 'YAML' : 'JSON';
  const targetFormat = isYamlToJson ? 'JSON' : 'YAML';
  const sourceExtensions = isYamlToJson ? '.yaml, .yml' : '.json';
  const outputExtension = isYamlToJson ? 'json' : 'yaml';
  const outputMimeType = isYamlToJson
    ? 'application/json;charset=utf-8'
    : 'application/yaml;charset=utf-8';

  const invalidateConversion = () => {
    conversionSequenceRef.current += 1;
    isRunningRef.current = false;
    setIsRunning(false);
  };

  const clearResult = () => {
    setResult(null);
    setError(null);
  };

  const handleDirectionChange = (nextDirection: JsonYamlDirection) => {
    if (nextDirection === direction) return;

    invalidateConversion();
    setDirection(nextDirection);
    clearResult();
  };

  const handleConvert = async () => {
    if (
      !rawText.trim() ||
      isRunningRef.current ||
      isReadingFileRef.current
    ) {
      return;
    }

    if (exceedsInputLimit(rawText)) {
      setError(getInputSizeError());
      clearResult();
      return;
    }

    const currentSequence = ++conversionSequenceRef.current;
    const inputSnapshot = rawText;
    const directionSnapshot = direction;

    isRunningRef.current = true;
    setIsRunning(true);
    clearResult();

    try {
      const response = await executeJsonAction<JsonYamlConvertResult>({
        type: 'yamlJson',
        rawText: inputSnapshot,
        direction: directionSnapshot,
      });

      if (
        !isMountedRef.current ||
        currentSequence !== conversionSequenceRef.current
      ) {
        return;
      }

      if (response.ok) {
        setResult(response.data);
      } else {
        setError(response.error);
      }
    } catch {
      if (
        !isMountedRef.current ||
        currentSequence !== conversionSequenceRef.current
      ) {
        return;
      }

      setError('Conversion failed unexpectedly. Please try again.');
    } finally {
      if (
        isMountedRef.current &&
        currentSequence === conversionSequenceRef.current
      ) {
        isRunningRef.current = false;
        setIsRunning(false);
      }
    }
  };

  const handleFile = async (file: File) => {
    if (isReadingFileRef.current) return;

    setError(null);

    const extension = file.name.split('.').pop()?.toLowerCase();
    const allowedExtensions = ['yaml', 'yml', 'json', 'txt'];

    if (!extension || !allowedExtensions.includes(extension)) {
      setError(
        'Unsupported file type. Choose a .yaml, .yml, .json, or .txt file.',
      );
      return;
    }

    const sizeGuard = validateJsonFileSize(file.size);

    if (!sizeGuard.ok) {
      setError(sizeGuard.error);
      return;
    }

    invalidateConversion();
    clearResult();

    const currentSequence = ++uploadSequenceRef.current;

    isReadingFileRef.current = true;
    setIsReadingFile(true);

    try {
      const content = await readFileAsText(file);

      if (
        !isMountedRef.current ||
        currentSequence !== uploadSequenceRef.current
      ) {
        return;
      }

      if (exceedsInputLimit(content)) {
        setError(getInputSizeError());
        return;
      }

      setRawText(content);
      setFileName(file.name);
    } catch {
      if (
        !isMountedRef.current ||
        currentSequence !== uploadSequenceRef.current
      ) {
        return;
      }

      setError(
        `Could not read "${file.name}". Ensure it is a readable UTF-8 text file.`,
      );
    } finally {
      if (
        isMountedRef.current &&
        currentSequence === uploadSequenceRef.current
      ) {
        isReadingFileRef.current = false;
        setIsReadingFile(false);
      }
    }
  };

  const handleClear = () => {
    invalidateConversion();

    uploadSequenceRef.current += 1;
    isReadingFileRef.current = false;
    setIsReadingFile(false);

    setRawText('');
    setFileName(null);
    clearResult();

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleReset = () => {
    handleClear();
    setDirection(DEFAULT_DIRECTION);
  };

  const handleTextChange = (nextText: string) => {
    invalidateConversion();

    if (exceedsInputLimit(nextText)) {
      setError(getInputSizeError());
      clearResult();
      return;
    }

    setRawText(nextText);
    setFileName(null);
    clearResult();
  };

  const outputBaseName = fileName
    ? fileName.replace(/\.(yaml|yml|json|txt)$/i, '')
    : 'converted';

  const outputFileName = `${outputBaseName}.${outputExtension}`;

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Conversion direction
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Choose which format to convert.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              handleDirectionChange(
                isYamlToJson ? 'json-to-yaml' : 'yaml-to-json',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Reverse direction
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleDirectionChange('yaml-to-json')}
            aria-pressed={isYamlToJson}
            className={`rounded-xl border px-3 py-3 text-left transition ${
              isYamlToJson
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <span className="block text-xs font-bold">YAML → JSON</span>
            <span className="mt-1 block text-[10px] opacity-75">
              Convert YAML configuration to JSON
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleDirectionChange('json-to-yaml')}
            aria-pressed={!isYamlToJson}
            className={`rounded-xl border px-3 py-3 text-left transition ${
              !isYamlToJson
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <span className="block text-xs font-bold">JSON → YAML</span>
            <span className="mt-1 block text-[10px] opacity-75">
              Convert JSON data to YAML
            </span>
          </button>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Source {sourceFormat}
            </h3>

            {fileName && (
              <span
                className="max-w-[180px] truncate rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                title={fileName}
              >
                {fileName}
              </span>
            )}

            {rawText && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {formatBytes(new TextEncoder().encode(rawText).length)}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".yaml,.yml,.json,.txt,text/plain,application/json"
              className="hidden"
              aria-label={`Choose a ${sourceFormat} file`}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handleFile(file);
                event.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isReadingFile}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              {isReadingFile ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Upload file
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={!rawText && !fileName && !isReadingFile && !error}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={
                !rawText &&
                !fileName &&
                direction === DEFAULT_DIRECTION &&
                !isReadingFile &&
                !error
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        <textarea
          value={rawText}
          onChange={(event) => handleTextChange(event.target.value)}
          placeholder={
            isYamlToJson
              ? 'Paste YAML here...\n\nname: Workbench\nversion: 1.0\nfeatures:\n  - formatter\n  - validator'
              : 'Paste JSON here...\n\n{\n  "name": "Workbench",\n  "version": "1.0",\n  "features": ["formatter", "validator"]\n}'
          }
          rows={12}
          spellCheck={false}
          disabled={isReadingFile}
          aria-label={`Source ${sourceFormat}`}
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-100 dark:placeholder:text-slate-500"
        />

        {!rawText && (
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
            <FileUp className="h-3.5 w-3.5" />
            <span>
              Paste text or upload {sourceExtensions} or .txt files. Maximum input size:{' '}
              {formatBytes(MAX_JSON_FILE_BYTES)}.
            </span>
          </div>
        )}
                {/* Processing Information */}
        <div className="flex items-start gap-2.5 rounded-xl border border-orange-200 bg-orange-50/70 px-3 py-2.5 dark:border-orange-800/60 dark:bg-orange-950/30">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-orange-600 dark:text-orange-400"
            aria-hidden="true"
          />

          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            <span className="font-semibold text-orange-700 dark:text-orange-400">
              Processing note:
            </span>{' '}
            Large files or complex operations may temporarily make WORKBENCH
            unresponsive for a few seconds. Please wait and avoid closing or
            refreshing the extension while your data is processing.
          </p>
        </div>
        {isReadingFile && (
          <p
            className="flex items-center gap-2 text-[11px] text-sky-700 dark:text-sky-300"
            role="status"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Reading file locally...
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Conversion runs locally in your browser.
          </p>

          <button
            type="button"
            disabled={isRunning || isReadingFile || !rawText.trim()}
            onClick={() => void handleConvert()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRunning ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            {isRunning ? 'Converting...' : `Convert to ${targetFormat}`}
          </button>
        </div>

        {error && (
          <AlertBanner
            variant="error"
            title={`${sourceFormat} Conversion Error`}
            message={error}
          />
        )}
      </section>

      {result && (
        <CodeOutputPanel
          title={`Converted ${result.targetFormat.toUpperCase()}`}
          subtitle={`${result.lineCount} lines • ${result.characterCount.toLocaleString()} characters • Converted locally`}
          code={result.convertedText}
          fileName={outputFileName}
          mimeType={outputMimeType}
          copyLabel={`Copy ${result.targetFormat.toUpperCase()}`}
          downloadLabel={`Download .${outputExtension}`}
        />
      )}

      <p className="px-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        Note: YAML comments are not represented in JSON and will not be preserved
        during conversion. YAML aliases are converted to their resolved values.
      </p>
    </div>
  );
}
