// Text Studio Domain Types and Shared Line Utilities

export type LineEnding = '\n' | '\r\n';

export function detectLineEnding(text: string): LineEnding {
  return text.includes('\r\n') ? '\r\n' : '\n';
}

export function splitLines(text: string): string[] {
  if (text === '') {
    return [];
  }
  return text.split(/\r\n|\n/);
}
