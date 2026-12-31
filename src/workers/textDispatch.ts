import type { OperationResult } from '../core/common/types';
import { countReadingText } from '../core/text/slugAndReading';
import {
  generateUrlSlug,
  type SlugOptions,
} from '../core/text';
import {
  computeTextStatistics,
  convertTextCase,
  deduplicateTextLines,
  diffTextLines,
  extractEmailsAndUrls,
  findAndReplaceText,
  runRegexTest,
  sortTextLines,

  type DeduplicateLinesOptions,
  type ExtractOptions,
  type RegexTestOptions,
  type SortLinesOptions,
  type TextCaseFormat,
  type TextDiffOptions,
  type TextFindReplaceOptions,
  type TextReplaceScope,
} from '../core/text';

// Shared Text Studio Worker Action Contract and Dispatcher

export type TextWorkerAction =
  | { type: 'readingStats'; rawText: string }
  | { type: 'diff'; originalText: string; modifiedText: string; options?: TextDiffOptions }
  | { type: 'dedupe'; rawText: string; options: DeduplicateLinesOptions }
  | { type: 'sort'; rawText: string; options: SortLinesOptions }
  | { type: 'case'; rawText: string; format: TextCaseFormat }
  | { type: 'stats'; rawText: string; wordsPerMinute?: number }
  | { type: 'regex'; options: RegexTestOptions }
  | { type: 'extract'; rawText: string; options: ExtractOptions }
  | {
    type: 'slug';
    rawText: string;
    options: SlugOptions;
    }
  | {
      type: 'findReplace';
      rawText: string;
      options: TextFindReplaceOptions;
      scope: TextReplaceScope;
    };

export interface TextWorkerRequest {
  id: number;
  action: TextWorkerAction;
}

export interface TextWorkerResponse {
  id: number;
  result: OperationResult<unknown>;
}

export function dispatchTextWorkerAction(action: TextWorkerAction): OperationResult<unknown> {
  switch (action.type) {
    case 'diff':
      return {
        ok: true,
        data: diffTextLines(action.originalText, action.modifiedText, action.options),
      };
    case 'readingStats':
      return {
        ok: true,
        data: countReadingText(action.rawText),
  };
    case 'dedupe':
      return {
        ok: true,
        data: deduplicateTextLines(action.rawText, action.options),
      };
    case 'sort':
      return {
        ok: true,
        data: sortTextLines(action.rawText, action.options),
      };
    case 'case':
      return {
        ok: true,
        data: convertTextCase(action.rawText, action.format),
      };
      case 'slug':
      return {
        ok: true,
        data: generateUrlSlug(action.rawText, action.options),
      };
    case 'stats':
      return {
        ok: true,
        data: computeTextStatistics(action.rawText, action.wordsPerMinute),
      };
    case 'regex':
      return runRegexTest(action.options);
    case 'extract':
      return {
        ok: true,
        data: extractEmailsAndUrls(action.rawText, action.options),
      };
    case 'findReplace':
      return findAndReplaceText(action.rawText, action.options, action.scope);
  }
}
