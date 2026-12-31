
import {
  useDeferredValue,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlignLeft,
  Check,
  Copy,
  Download,
  FileText,
  FileUp,
  Replace,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';

import {
  copyTextToClipboard,
  downloadTextFile,
  readFileAsText,
} from '../../../core/common/browserIO';

import {
  MAX_TEXT_FILE_BYTES,
  formatBytes,
} from '../../../core/common/fileGuards';

// WORKBENCH - Plain Text Editor

type EditorStats = {
  characters: number;
  charactersWithoutSpaces: number;
  words: number;
  lines: number;
  paragraphs: number;
};

/**
 * Calculates document statistics in one pass.
 * Avoids repeated split(), replace(), and temporary arrays.
 */
function calculateStats(text: string): EditorStats {
  if (!text) {
    return {
      characters: 0,
      charactersWithoutSpaces: 0,
      words: 0,
      lines: 0,
      paragraphs: 0,
    };
  }

  let charactersWithoutSpaces = 0;
  let words = 0;
  let lines = 1;
  let paragraphs = 0;

  let insideWord = false;
  let lineHasContent = false;
  let insideParagraph = false;

  for (let i = 0; i < text.length; i++) {
    const character = text[i];

    if (character === undefined) continue;

    const isLineBreak = character === '\n' || character === '\r';

    if (isLineBreak) {
      lines++;

      if (character === '\r' && text[i + 1] === '\n') {
        i++;
      }

      if (!lineHasContent) {
        insideParagraph = false;
      }

      lineHasContent = false;
      insideWord = false;
      continue;
    }

    const isWhitespace = /\s/u.test(character);

    if (!isWhitespace) {
      charactersWithoutSpaces++;

      if (!insideWord) {
        words++;
        insideWord = true;
      }

      lineHasContent = true;

      if (!insideParagraph) {
        paragraphs++;
        insideParagraph = true;
      }
    } else {
      insideWord = false;
    }
  }

  return {
    characters: text.length,
    charactersWithoutSpaces,
    words,
    lines,
    paragraphs,
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

/**
 * Counts matches without allocating an array containing every match.
 */
function countMatches(
  text: string,
  search: string,
  caseSensitive: boolean,
): number {
  if (!text || !search) return 0;

  const pattern = new RegExp(
    escapeRegExp(search),
    caseSensitive ? 'gu' : 'giu',
  );

  let count = 0;

  while (pattern.exec(text) !== null) {
    count++;
  }

  return count;
}

export function TextEditorTool() {
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('untitled.txt');

  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [showFindReplace, setShowFindReplace] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  // Defer expensive document calculations while typing.
  const deferredText = useDeferredValue(text);
  const deferredFindText = useDeferredValue(findText);
  const deferredCaseSensitive = useDeferredValue(caseSensitive);

  const stats = useMemo(
    () => calculateStats(deferredText),
    [deferredText],
  );

  const matchCount = useMemo(
    () =>
      countMatches(
        deferredText,
        deferredFindText,
        deferredCaseSensitive,
      ),
    [deferredText, deferredFindText, deferredCaseSensitive],
  );

  const updateText = (value: string) => {
    setText(value);
    setError(null);
    setFeedback(null);
  };

  const handleFileImport = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError(null);
    setFeedback(null);

    const allowedExtensions = /\.(txt|md|markdown|log)$/iu;

    if (!allowedExtensions.test(file.name)) {
      setError('Please select a .txt, .md, .markdown, or .log file.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_TEXT_FILE_BYTES) {
      setError(
        `File is too large (${formatBytes(file.size)}). Maximum allowed size is ${formatBytes(MAX_TEXT_FILE_BYTES)}.`,
      );
      event.target.value = '';
      return;
    }

    setIsLoading(true);

    try {
      const content = await readFileAsText(file);

      setText(content);
      setFileName(file.name);
      setFindText('');
      setReplaceText('');
      setFeedback('File imported successfully.');
    } catch {
      setError('Unable to read this file. Please try another file.');
    } finally {
      setIsLoading(false);
      event.target.value = '';
    }
  };

  const handleCopy = async () => {
    if (!text) {
      setError('There is no text to copy.');
      return;
    }

    setError(null);

    try {
      const success = await copyTextToClipboard(text);

      if (success) {
        setFeedback('Text copied to clipboard.');
      } else {
        setError('Copy failed. Check your browser clipboard permissions.');
      }
    } catch {
      setError('Unable to copy text. Please try again.');
    }
  };

  const handleDownload = (extension: 'txt' | 'md') => {
    const baseName = fileName.replace(/\.[^.]+$/u, '') || 'untitled';
    const outputName = `${baseName}.${extension}`;

    try {
      downloadTextFile(
        text,
        outputName,
        'text/plain;charset=utf-8',
      );

      setFeedback(`Download started: ${outputName}`);
      setError(null);
    } catch {
      setError('Unable to download the file. Please try again.');
    }
  };

  const handleClear = () => {
    if (!text) return;

    setText('');
    setFileName('untitled.txt');
    setFindText('');
    setReplaceText('');
    setError(null);
    setFeedback('Editor cleared.');

    editorRef.current?.focus();
  };

  const handleFindReplace = (replaceAll: boolean) => {
    if (!findText) {
      setError('Enter some text to find first.');
      return;
    }

    if (!text) {
      setError('There is no document text to search.');
      return;
    }

    try {
      const flags = caseSensitive ? 'gu' : 'giu';
      const pattern = new RegExp(escapeRegExp(findText), flags);

      const count = countMatches(text, findText, caseSensitive);

      if (count === 0) {
        setError('No matches found.');
        return;
      }

      const replacementPattern = replaceAll
        ? pattern
        : new RegExp(
            escapeRegExp(findText),
            caseSensitive ? 'u' : 'iu',
          );

      const finalText = text.replace(
        replacementPattern,
        () => replaceText,
      );

      if (finalText === text) {
        setFeedback(
          `${count} match${count === 1 ? '' : 'es'} found. The replacement made no changes.`,
        );
        setError(null);
        return;
      }

      setText(finalText);

      setFeedback(
        replaceAll
          ? `${count} occurrence(s) replaced.`
          : 'First matching occurrence replaced.',
      );

      setError(null);
      editorRef.current?.focus();
    } catch {
      setError('Something went wrong while replacing text.');
    }
  };

  const handleReset = () => {
    setFindText('');
    setReplaceText('');
    setShowFindReplace(false);
    setError(null);
    setFeedback(null);

    editorRef.current?.focus();
  };

  return (
    <div className="space-y-4">

      {/* Editor Toolbar */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-900">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <FileText className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Text Editor
              </h2>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {fileName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <FileUp className="h-3.5 w-3.5" />
              {isLoading ? 'Opening...' : 'Open File'}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.markdown,.log"
              onChange={handleFileImport}
              className="hidden"
              aria-label="Import a text file"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">

          <button
            type="button"
            onClick={() => setShowFindReplace((previous) => !previous)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              showFindReplace
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            Find & Replace
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            disabled={!text}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy
          </button>

          <button
            type="button"
            onClick={() => handleDownload('txt')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Download className="h-3.5 w-3.5" />
            Save .txt
          </button>

          <button
            type="button"
            onClick={() => handleDownload('md')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 dark:hover:bg-emerald-900"
          >
            Save .md
          </button>

          <button
            type="button"
            onClick={handleClear}
            disabled={!text}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-40 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </section>

      {/* Find & Replace Panel */}
      {showFindReplace && (
        <section className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5 dark:border-emerald-900 dark:bg-emerald-950/20">

          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Find & Replace
            </h3>

            <button
              type="button"
              onClick={() => setShowFindReplace(false)}
              aria-label="Close Find and Replace"
              className="rounded-lg p-1 text-slate-500 hover:bg-white dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2">

            <label className="space-y-1">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Find
              </span>
              <input
                type="text"
                value={findText}
                onChange={(event) => {
                  setFindText(event.target.value);
                  setError(null);
                }}
                placeholder="Enter text to find..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Replace with
              </span>
              <input
                type="text"
                value={replaceText}
                onChange={(event) => setReplaceText(event.target.value)}
                placeholder="Replacement text..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(event) => setCaseSensitive(event.target.checked)}
                className="h-3.5 w-3.5 accent-emerald-600"
              />
              Case sensitive
            </label>

            <span
              className="text-[11px] text-slate-500 dark:text-slate-400"
              aria-live="polite"
            >
              {matchCount.toLocaleString()} match{matchCount === 1 ? '' : 'es'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleFindReplace(false)}
              disabled={!findText || !text}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 disabled:opacity-40 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
            >
              <Replace className="h-3.5 w-3.5" />
              Replace First
            </button>

            <button
              type="button"
              onClick={() => handleFindReplace(true)}
              disabled={!findText || !text}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
            >
              <Replace className="h-3.5 w-3.5" />
              Replace All
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>
        </section>
      )}

      {/* Status Messages */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
        >
          <X className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      )}

      {feedback && !error && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          <Check className="h-3.5 w-3.5 shrink-0" />
          {feedback}
        </div>
      )}

      {/* Main Editing Workspace */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-900">

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <AlignLeft className="h-3.5 w-3.5" />
            Editing Workspace
          </div>

          <span className="text-[10px] text-slate-400 dark:text-slate-500">
            Plain text • Local processing
          </span>
        </div>

        <textarea
          ref={editorRef}
          value={text}
          onChange={(event) => updateText(event.target.value)}
          placeholder="Start typing here, or open a text file..."
          spellCheck={false}
          aria-label="Text editor workspace"
          className="min-h-[380px] w-full resize-y border-0 bg-white p-4 font-mono text-xs leading-6 text-slate-800 outline-none placeholder:text-slate-400 focus:ring-0 dark:bg-slate-900 dark:text-slate-200 dark:placeholder:text-slate-600 sm:min-h-[480px]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800">
          <span className="text-[10px] text-slate-500 dark:text-slate-400">
            Your document stays in this browser session.
          </span>

          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
            {stats.characters.toLocaleString()} characters
          </span>
        </div>
      </section>

      {/* Document Statistics */}
      <section className="space-y-2">
        <h3 className="text-xs font-bold text-slate-700 dark:text-slate-200">
          Document Statistics
        </h3>

        <div className="grid grid-cols-2 gap-2 min-[600px]:grid-cols-5">

          {[
            {
              label: 'Words',
              value: stats.words,
              color: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300',
            },
            {
              label: 'Characters',
              value: stats.characters,
              color: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/50 dark:text-sky-300',
            },
            {
              label: 'Without Spaces',
              value: stats.charactersWithoutSpaces,
              color: 'border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900 dark:bg-violet-950/50 dark:text-violet-300',
            },
            {
              label: 'Lines',
              value: stats.lines,
              color: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300',
            },
            {
              label: 'Paragraphs',
              value: stats.paragraphs,
              color: 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`rounded-xl border p-3 ${stat.color}`}
            >
              <p className="text-[10px] font-semibold opacity-80">
                {stat.label}
              </p>
              <p className="mt-1 text-lg font-extrabold tabular-nums">
                {stat.value.toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Keyboard Information */}
      <p className="text-center text-[10px] leading-relaxed text-slate-400 dark:text-slate-500">
        Standard editing shortcuts supported: Ctrl+A, Ctrl+C, Ctrl+V,
        Ctrl+X and Ctrl+Z.
      </p>
    </div>
  );
}
