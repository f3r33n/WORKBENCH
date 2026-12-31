import { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  Eraser,
  FileCode2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { copyTextToClipboard } from '../../../core/common/browserIO';
import {
  formatSqlQuery,
  type SqlFormatStyle,
  type SqlKeywordCase,
} from '../../../core/dev';

const STYLES: Array<{
  id: SqlFormatStyle;
  label: string;
  description: string;
}> = [
  {
    id: 'standard',
    label: 'Standard',
    description: 'Readable indentation',
  },
  {
    id: 'compact',
    label: 'Compact',
    description: 'Fewer line breaks',
  },
  {
    id: 'minify',
    label: 'Minify',
    description: 'Single-line output',
  },
];

const SQL_EXAMPLES = [
  {
    label: 'SELECT',
    value:
      "select id, name, email from users where status = 'active' order by name;",
  },
  {
    label: 'JOIN',
    value:
      'select u.id, u.name, o.total from users u left join orders o on u.id = o.user_id where o.total > 100 order by o.total desc;',
  },
  {
    label: 'GROUP BY',
    value:
      'select department, count() as employees, avg(salary) as average_salary from employees group by department having count() > 2 order by average_salary desc;',
  },
];

function countLines(value: string): number {
  if (value.length === 0) return 0;

  let lines = 1;

  for (let index = 0; index < value.length; index += 1) {
    if (value[index] === '\r') {
      lines += 1;

      if (value[index + 1] === '\n') {
        index += 1;
      }
    } else if (value[index] === '\n') {
      lines += 1;
    }
  }

  return lines;
}

export function SqlFormatterTool() {
  const [rawSql, setRawSql] = useState('');
  const [style, setStyle] = useState<SqlFormatStyle>('standard');
  const [indentSpaces, setIndentSpaces] = useState<2 | 4>(2);
  const [keywordCase, setKeywordCase] =
    useState<SqlKeywordCase>('uppercase');
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const result = useMemo(
    () =>
      formatSqlQuery(rawSql, {
        style,
        indentSpaces,
        keywordCase,
      }),
    [rawSql, style, indentSpaces, keywordCase],
  );

  const hasInput = rawSql.trim().length > 0;
  const output = hasInput ? result.outputText : '';

  const inputLines = countLines(rawSql);
  const outputLines = countLines(output);

  const handleClear = () => {
    setRawSql('');
    setCopied(false);
    setDownloaded(false);
  };

  const handleReset = () => {
    setRawSql('');
    setStyle('standard');
    setIndentSpaces(2);
    setKeywordCase('uppercase');
    setCopied(false);
    setDownloaded(false);
  };

  const handleCopy = async () => {
    if (!output) return;

    const success = await copyTextToClipboard(output);

    if (success) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = () => {
    if (!output) return;

    const blob = new Blob([output], {
      type: 'application/sql;charset=utf-8',
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download =
      style === 'minify' ? 'minified.sql' : 'formatted.sql';

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 1800);
  };

  return (
    <div className="space-y-3 text-slate-800 dark:text-slate-100">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Code2 className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-sm font-extrabold">SQL Formatter</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Format, organize and minify SQL queries
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Formatting Style
          </span>
          <span className="text-[10px] text-slate-400">
            Live preview
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {STYLES.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                setStyle(option.id);
                setCopied(false);
              }}
              aria-pressed={style === option.id}
              className={`rounded-xl border p-2 text-left transition ${
                style === option.id
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <span className="block text-xs font-extrabold">
                {option.label}
              </span>
              <span className="mt-0.5 block text-[9px] leading-tight opacity-70">
                {option.description}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Keyword case
          </span>

          <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            {(
              [
                { id: 'uppercase', label: 'UPPERCASE' },
                { id: 'preserve', label: 'Preserve' },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  setKeywordCase(option.id);
                  setCopied(false);
                }}
                aria-pressed={keywordCase === option.id}
                className={`rounded-md px-2.5 py-1 text-[10px] font-bold transition ${
                  keywordCase === option.id
                    ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-300'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {style !== 'minify' && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Indentation
            </span>

            <div className="flex gap-1.5">
              {([2, 4] as const).map((spaces) => (
                <button
                  key={spaces}
                  type="button"
                  onClick={() => {
                    setIndentSpaces(spaces);
                    setCopied(false);
                  }}
                  aria-pressed={indentSpaces === spaces}
                  className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
                    indentSpaces === spaces
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {spaces} spaces
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="sql-input"
            className="text-xs font-bold text-slate-700 dark:text-slate-200"
          >
            SQL Input
          </label>

          <button
            type="button"
            onClick={handleClear}
            disabled={rawSql === ''}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-red-600 disabled:opacity-40 dark:text-slate-400"
          >
            <Eraser className="h-3 w-3" />
            Clear
          </button>
        </div>

        <textarea
          id="sql-input"
          rows={5}
          value={rawSql}
          onChange={(event) => {
            setRawSql(event.target.value);
            setCopied(false);
            setDownloaded(false);
          }}
          spellCheck={false}
          placeholder="select u.id, u.name, o.total from users u left join orders o on u.id = o.user_id where u.status = 'active' order by o.total desc;"
          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
        />

        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span>{rawSql.length.toLocaleString()} characters</span>
          <span>
            {inputLines} {inputLines === 1 ? 'line' : 'lines'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-[10px] font-semibold text-slate-400">
            Examples:
          </span>

          {SQL_EXAMPLES.map((example) => (
            <button
              key={example.label}
              type="button"
              onClick={() => {
                setRawSql(example.value);
                setCopied(false);
                setDownloaded(false);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-700"
            >
              {example.label}
            </button>
          ))}
        </div>
      </section>

      {hasInput ? (
        <section className="space-y-2 rounded-2xl border border-emerald-200 bg-white p-3 dark:border-emerald-900/70 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                <FileCode2 className="h-4 w-4" />
              </div>

              <div>
                <h3 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                  {style === 'minify' ? 'Minified SQL' : 'Formatted SQL'}
                </h3>
                <p className="text-[10px] text-slate-400">
                  {style === 'standard'
                    ? 'Standard indentation'
                    : style === 'compact'
                      ? 'Compact formatting'
                      : 'Whitespace minimized'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-emerald-700"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {downloaded ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" />
                    Saved
                  </>
                ) : (
                  <>
                    <Download className="h-3 w-3" />
                    Download
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950">
            <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-400" />
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
              </div>

              <span className="text-[9px] font-medium text-slate-500">
                {style === 'minify' ? 'minified.sql' : 'formatted.sql'}
              </span>
            </div>

            <pre className="max-h-72 overflow-auto p-3 font-mono text-[11px] leading-relaxed text-emerald-800 dark:text-emerald-200">
              {output}
            </pre>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
              <p className="text-[10px] text-slate-400">Input lines</p>
              <p className="mt-0.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                {inputLines}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
              <p className="text-[10px] text-slate-400">Output lines</p>
              <p className="mt-0.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                {outputLines}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-800">
              <p className="text-[10px] text-slate-400">Output size</p>
              <p className="mt-0.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                {output.length.toLocaleString()} chars
              </p>
            </div>
          </div>
        </section>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 px-3 py-3 text-center dark:border-slate-700">
          <Sparkles className="mx-auto h-5 w-5 text-slate-400" />
          <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
            Your formatted SQL appears here
          </p>
          <p className="mt-0.5 text-[10px] text-slate-400">
            Paste a query or choose an example above.
          </p>
        </div>
      )}

      <p className="text-[10px] leading-relaxed text-slate-400">
        {result.disclaimer}
      </p>
    </div>
  );
}