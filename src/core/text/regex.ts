import type { OperationResult } from '../common/types';

// Tool 6: Regex Tester (Zero-Length Guarded, No eval)

export interface RegexFlags {
  global: boolean;
  ignoreCase: boolean;
  multiline: boolean;
  dotAll: boolean;
  unicode: boolean;
}

export interface RegexTestOptions {
  pattern: string;
  flags: RegexFlags;
  testText: string;
  replacementPattern?: string;
  includeReplacement?: boolean;
  maxCollectedMatches?: number;
}

export interface RegexMatchDetail {
  matchNumber: number;
  index: number;
  endIndex: number;
  matchedText: string;
  groups: Array<string | undefined>;
  namedGroups?: Record<string, string | undefined>;
}

export interface RegexTestResult {
  flagsString: string;
  totalMatches: number;
  truncatedMatches: boolean;
  matches: RegexMatchDetail[];
  replacedText?: string;
}

export function buildRegexFlagsString(flags: RegexFlags): string {
  let str = '';
  if (flags.global) str += 'g';
  if (flags.ignoreCase) str += 'i';
  if (flags.multiline) str += 'm';
  if (flags.dotAll) str += 's';
  if (flags.unicode) str += 'u';
  return str;
}

export function runRegexTest(options: RegexTestOptions): OperationResult<RegexTestResult> {
  if (options.pattern === '') {
    return { ok: false, error: 'Enter a regular expression pattern to test.' };
  }

  const flagsString = buildRegexFlagsString(options.flags);
  let regex: RegExp;
  try {
    regex = new RegExp(options.pattern, flagsString);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid regular expression.';
    return { ok: false, error: `Invalid regular expression: ${msg}` };
  }

  const maxCollected = options.maxCollectedMatches ?? 500;
  const matches: RegexMatchDetail[] = [];
  let totalMatches = 0;

  if (!options.flags.global) {
    const single = regex.exec(options.testText);
    if (single) {
      totalMatches = 1;
      matches.push({
        matchNumber: 1,
        index: single.index,
        endIndex: single.index + single[0].length,
        matchedText: single[0],
        groups: single.slice(1),
        namedGroups: single.groups ? { ...single.groups } : undefined,
      });
    }
  } else {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(options.testText)) !== null) {
      totalMatches += 1;
      if (matches.length < maxCollected) {
        matches.push({
          matchNumber: totalMatches,
          index: match.index,
          endIndex: match.index + match[0].length,
          matchedText: match[0],
          groups: match.slice(1),
          namedGroups: match.groups ? { ...match.groups } : undefined,
        });
      }

      // Guard against infinite loops on zero-length matches (e.g. ^, $, a*)
      if (match[0].length === 0) {
        if (regex.lastIndex >= options.testText.length) {
          break;
        }
        const cp = options.flags.unicode
          ? options.testText.codePointAt(regex.lastIndex)
          : undefined;
        regex.lastIndex += cp !== undefined && cp > 0xffff ? 2 : 1;
      }
    }
  }

  let replacedText: string | undefined;
  if (options.includeReplacement) {
    const replaceRegex = new RegExp(options.pattern, flagsString);
    replacedText = options.testText.replace(replaceRegex, options.replacementPattern ?? '');
  }

  return {
    ok: true,
    data: {
      flagsString,
      totalMatches,
      truncatedMatches: totalMatches > matches.length,
      matches,
      replacedText,
    },
  };
}
