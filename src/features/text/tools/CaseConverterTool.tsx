
import { useEffect, useState } from 'react';
import type { TextCaseFormat } from '../../../core/text';
import { CodeOutputPanel } from '../../../components/tool-shell/CodeOutputPanel';
import { TextInputPanel } from '../../../components/tool-shell/TextInputPanel';
import { executeTextAction } from '../../../workers/textWorkerClient';

// Tool 4: Case Converter (9 Formats)

const CASE_FORMATS: Array<{ id: TextCaseFormat; label: string; example: string }> = [
  { id: 'upper', label: 'UPPERCASE', example: 'HELLO WORLD' },
  { id: 'lower', label: 'lowercase', example: 'hello world' },
  { id: 'title', label: 'Title Case', example: 'Hello World' },
  { id: 'sentence', label: 'Sentence case', example: 'Hello world' },
  { id: 'camel', label: 'camelCase', example: 'helloWorld' },
  { id: 'pascal', label: 'PascalCase', example: 'HelloWorld' },
  { id: 'snake', label: 'snake_case', example: 'hello_world' },
  { id: 'kebab', label: 'kebab-case', example: 'hello-world' },
  { id: 'constant', label: 'CONSTANT_CASE', example: 'HELLO_WORLD' },
];

interface ConversionState {
  input: string;
  format: TextCaseFormat;
  output: string;
  error: string | null;
}

export function CaseConverterTool() {
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [format, setFormat] = useState<TextCaseFormat>('title');
  const [conversion, setConversion] = useState<ConversionState | null>(null);

  useEffect(() => {
    if (rawText === '') return;

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        const result = await executeTextAction<string>({
          type: 'case',
          rawText,
          format,
        });

        if (cancelled) return;

        setConversion({
          input: rawText,
          format,
          output: result.ok ? result.data : '',
          error: result.ok ? null : result.error,
        });
      } catch {
        if (cancelled) return;

        setConversion({
          input: rawText,
          format,
          output: '',
          error: 'Text conversion failed unexpectedly. Please try again.',
        });
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [rawText, format]);

  const conversionIsCurrent =
    conversion !== null &&
    conversion.input === rawText &&
    conversion.format === format;

  const isProcessing = rawText !== '' && !conversionIsCurrent;
  const conversionError = conversionIsCurrent ? conversion.error : null;

  const handleClear = () => {
    setRawText('');
    setConversion(null);
  };

  const handleReset = () => {
    setRawText('');
    setFileName(null);
    setConversion(null);
  };

  return (
    <div className="space-y-4">
      <TextInputPanel
        rawText={rawText}
        fileName={fileName}
        onRawTextChange={(txt, name) => {
          setRawText(txt);
          if (name !== undefined) setFileName(name);
        }}
        onClear={handleClear}
        onReset={handleReset}
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800">Select Case Format</h3>
          <span className="text-[11px] text-slate-500">
            Identifier formats convert each line independently.
          </span>
        </div>

        <div className="grid grid-cols-2 min-[460px]:grid-cols-3 gap-2">
          {CASE_FORMATS.map((item) => {
            const active = format === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFormat(item.id)}
                className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-2xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold">{item.label}</div>
                <div className="mt-0.5 font-mono text-[10px] text-slate-500">
                  {item.example}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {isProcessing && (
        <div
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600"
          role="status"
          aria-live="polite"
        >
          Converting text... Large files may take a little longer.
        </div>
      )}

      {conversionError && (
        <div
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          role="alert"
        >
          {conversionError}
        </div>
      )}

      {rawText !== '' && conversionIsCurrent && !conversionError && (
        <CodeOutputPanel
          title={`Converted Output (${CASE_FORMATS.find((c) => c.id === format)?.label})`}
          subtitle="Original text above remains untouched"
          code={conversion.output}
          fileName={fileName ? `${format}-${fileName}` : `${format}.txt`}
          mimeType="text/plain;charset=utf-8"
          copyLabel="Copy Output"
          downloadLabel="Download .txt"
          theme="light"
          wrapLines
        />
      )}
    </div>
  );
}
