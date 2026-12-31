
import { useState } from 'react';
import { Check, Copy, Play, ShieldCheck } from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import type { JsonSchemaValidationResult } from '../../../core/json';
import { executeJsonAction } from '../../../workers/jsonWorkerClient';
import { AlertBanner } from '../../../components/tool-shell/AlertBanner';
import { JsonInputPanel } from '../../../components/tool-shell/JsonInputPanel';

export function JsonSchemaValidatorTool() {
  const [rawText, setRawText] = useState('');
  const [dataFile, setDataFile] = useState<string | null>(null);
  const [rawSchema, setRawSchema] = useState('');
  const [schemaFile, setSchemaFile] = useState<string | null>(null);

  const [result, setResult] = useState<JsonSchemaValidationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [copied, setCopied] = useState(false);

  const clearResults = () => {
    setResult(null);
    setError(null);
    setCopied(false);
  };

  const handleValidate = async () => {
    clearResults();
    setIsRunning(true);

    try {
      const res = await executeJsonAction<JsonSchemaValidationResult>({
        type: 'jsonSchema',
        rawText,
        rawSchema,
      });

      if (res.ok) {
        setResult(res.data);
      } else {
        setError(res.error);
      }
    } catch {
      setError('An unexpected error occurred during JSON Schema validation.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleCopyReport = async () => {
    if (!result) return;

    const report = {
      valid: result.valid,
      errorCount: result.errorCount,
      errors: result.errors,
    };

    const ok = await copyTextToClipboard(JSON.stringify(report, null, 2));

    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const handleClearData = () => {
    setRawText('');
    clearResults();
  };

  const handleResetData = () => {
    setRawText('');
    setDataFile(null);
    clearResults();
  };

  const handleClearSchema = () => {
    setRawSchema('');
    clearResults();
  };

  const handleResetSchema = () => {
    setRawSchema('');
    setSchemaFile(null);
    clearResults();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 min-[780px]:grid-cols-2 gap-3">
        <JsonInputPanel
          title="JSON Data"
          rawText={rawText}
          fileName={dataFile}
          placeholder="Paste the JSON document you want to validate..."
          onRawTextChange={(txt, name) => {
            setRawText(txt);
            if (name !== undefined) setDataFile(name);
            clearResults();
          }}
          onClear={handleClearData}
          onReset={handleResetData}
          compact
        />

        <JsonInputPanel
          title="JSON Schema (Draft-07)"
          rawText={rawSchema}
          fileName={schemaFile}
          placeholder="Paste your JSON Schema here..."
          onRawTextChange={(txt, name) => {
            setRawSchema(txt);
            if (name !== undefined) setSchemaFile(name);
            clearResults();
          }}
          onClear={handleClearSchema}
          onReset={handleResetSchema}
          compact
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-slate-500">
          Validates locally using JSON Schema Draft-07. Input data is never modified.
        </p>

        <button
          type="button"
          disabled={isRunning || !rawText.trim() || !rawSchema.trim()}
          onClick={() => void handleValidate()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" />
          {isRunning ? 'Validating...' : 'Validate JSON'}
        </button>
      </div>

      {error && (
        <AlertBanner
          variant="error"
          title="Validation Could Not Run"
          message={error}
        />
      )}

      {result && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Validation Results
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {result.valid
                  ? 'Your JSON document satisfies the supplied schema.'
                  : `${result.errorCount} validation error${result.errorCount === 1 ? '' : 's'} found.`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyReport()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Report
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Validation Status
              </div>
              <div
                className={`mt-1 flex items-center gap-1.5 text-sm font-bold ${
                  result.valid ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                {result.valid ? 'Valid' : 'Invalid'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Validation Errors
              </div>
              <div className="mt-1 text-sm font-bold text-slate-800">
                {result.errorCount}
              </div>
            </div>
          </div>

          {result.valid ? (
            <AlertBanner
              variant="success"
              title="Schema Validation Passed"
              message="All checked properties and constraints match the supplied JSON Schema."
            />
          ) : (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Validation Issues
              </h4>

              <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {result.errors.map((item, index) => (
                  <div
                    key={`${item.instancePath}-${item.keyword}-${index}`}
                    className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-900/60 dark:bg-rose-950/30"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <code className="break-all font-mono text-xs font-bold text-rose-900 dark:text-rose-300">
                        {item.instancePath}
                      </code>
                      <span className="rounded-full border border-rose-200 bg-white px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:border-rose-800 dark:bg-rose-900/50 dark:text-rose-300">
                        {item.keyword}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      {item.message}
                    </p>

                    <details className="text-[11px] text-slate-500 dark:text-slate-400">
                      <summary className="cursor-pointer font-semibold">
                        Technical details
                      </summary>
                      <div className="mt-2 space-y-1">
                        <p className="break-all">
                          Schema path: <code>{item.schemaPath}</code>
                        </p>
                        <pre className="overflow-x-auto rounded-lg bg-white p-2 font-mono text-[10px] dark:bg-slate-900 dark:text-slate-300">
                          {JSON.stringify(item.params, null, 2)}
                        </pre>
                      </div>
                    </details>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900">
        <h3 className="text-sm font-bold text-slate-800">
          What can this validator check?
        </h3>
        <div className="grid grid-cols-1 gap-2 text-xs text-slate-600 dark:text-slate-300 min-[500px]:grid-cols-2">
          {[
            'Required properties and missing fields',
            'Data types: string, number, boolean, array, object and null',
            'Nested object properties',
            'Array item validation',
            'Minimum and maximum values',
            'String length and pattern constraints',
            'Additional properties',
            'Multiple validation errors at once',
          ].map((feature) => (
            <div key={feature} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>{feature}</span>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-400">
          Uses Draft-07 schema validation with local references. Remote schema references and asynchronous schemas are not supported.
        </p>
      </section>
    </div>
  );
}
