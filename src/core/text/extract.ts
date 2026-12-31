
export type ExtractMode = 'emails' | 'urls' | 'both';

export interface ExtractOptions {
  mode: ExtractMode;
  deduplicate?: boolean;
  caseInsensitiveEmails?: boolean;
}

export interface ExtractedItem {
  kind: 'email' | 'url';
  value: string;
  index: number;
}

export interface ExtractResult {
  items: ExtractedItem[];
  totalMatchesBeforeDedupe: number;
  emailCount: number;
  urlCount: number;
  outputText: string;
  scopeNote: string;
}

const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_PATTERN = /https?:\/\/[^\s<>"'`]+/gi;

/**
 * Removes trailing punctuation while preserving balanced brackets.
 * Counts brackets once instead of repeatedly scanning the URL.
 */
function trimTrailingUrlPunctuation(rawUrl: string): string {
  let roundOpen = 0;
  let roundClose = 0;
  let squareOpen = 0;
  let squareClose = 0;
  let curlyOpen = 0;
  let curlyClose = 0;

  for (let i = 0; i < rawUrl.length; i++) {
    switch (rawUrl[i]) {
      case '(':
        roundOpen++;
        break;
      case ')':
        roundClose++;
        break;
      case '[':
        squareOpen++;
        break;
      case ']':
        squareClose++;
        break;
      case '{':
        curlyOpen++;
        break;
      case '}':
        curlyClose++;
        break;
    }
  }

  let end = rawUrl.length;

  while (end > 0) {
    const last = rawUrl[end - 1]!;

    if (/[.,;:!?]/.test(last)) {
      end--;
      continue;
    }

    if (last === ')' && roundClose > roundOpen) {
      roundClose--;
      end--;
      continue;
    }

    if (last === ']' && squareClose > squareOpen) {
      squareClose--;
      end--;
      continue;
    }

    if (last === '}' && curlyClose > curlyOpen) {
      curlyClose--;
      end--;
      continue;
    }

    break;
  }

  return end === rawUrl.length ? rawUrl : rawUrl.slice(0, end);
}

export function extractEmailsAndUrls(
  rawText: string,
  options: ExtractOptions,
): ExtractResult {
  const scopeNote =
    'Pattern-based extraction matches common email formats and HTTP/HTTPS URLs; it does not verify domain reachability or full RFC address deliverability.';

  if (!rawText) {
    return {
      items: [],
      totalMatchesBeforeDedupe: 0,
      emailCount: 0,
      urlCount: 0,
      outputText: '',
      scopeNote,
    };
  }

  const emailItems: ExtractedItem[] = [];
  const urlItems: ExtractedItem[] = [];

  if (options.mode === 'emails' || options.mode === 'both') {
    const emailRegex = new RegExp(EMAIL_PATTERN.source, 'g');
    let match: RegExpExecArray | null;

    while ((match = emailRegex.exec(rawText)) !== null) {
      emailItems.push({
        kind: 'email',
        value: match[0],
        index: match.index,
      });
    }
  }

  if (options.mode === 'urls' || options.mode === 'both') {
    const urlRegex = new RegExp(URL_PATTERN.source, 'gi');
    let match: RegExpExecArray | null;

    while ((match = urlRegex.exec(rawText)) !== null) {
      const trimmed = trimTrailingUrlPunctuation(match[0]);

      if (/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed)) {
        urlItems.push({
          kind: 'url',
          value: trimmed,
          index: match.index,
        });
      }
    }
  }

  // Merge the already-positioned matches instead of sorting the entire array.
  const totalMatchesBeforeDedupe = emailItems.length + urlItems.length;
  const orderedItems: ExtractedItem[] = [];

  let emailIndex = 0;
  let urlIndex = 0;

  while (
    emailIndex < emailItems.length ||
    urlIndex < urlItems.length
  ) {
    const email = emailItems[emailIndex];
    const url = urlItems[urlIndex];

    if (
      email &&
      (!url || email.index <= url.index)
    ) {
      orderedItems.push(email);
      emailIndex++;
    } else if (url) {
      orderedItems.push(url);
      urlIndex++;
    }
  }

  const deduplicate = options.deduplicate ?? true;
  const caseInsensitiveEmails = options.caseInsensitiveEmails ?? true;

  const seen = new Set<string>();
  const finalItems: ExtractedItem[] = [];

  for (const item of orderedItems) {
    if (!deduplicate) {
      finalItems.push(item);
      continue;
    }

    const dedupeKey =
      item.kind === 'email' && caseInsensitiveEmails
        ? `email:${item.value.toLowerCase()}`
        : `${item.kind}:${item.value}`;

    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      finalItems.push(item);
    }
  }

  let emailCount = 0;
  let urlCount = 0;

  for (const item of finalItems) {
    if (item.kind === 'email') {
      emailCount++;
    } else {
      urlCount++;
    }
  }

  return {
    items: finalItems,
    totalMatchesBeforeDedupe,
    emailCount,
    urlCount,
    outputText: finalItems.map((item) => item.value).join('\n'),
    scopeNote,
  };
}
