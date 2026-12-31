// JSON Domain Types

export type JsonPrimitive = string | number | boolean | null;

export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export type JsonValueType = 'string' | 'number' | 'boolean' | 'null' | 'array' | 'object';

export type JsonIndentation = '2-spaces' | '4-spaces' | 'tab';

export interface JsonSyntaxErrorInfo {
  message: string;
  line: number | null;
  column: number | null;
  position: number | null;
  hints: string[];
}

export type JsonParseOutcome =
  | { ok: true; value: JsonValue }
  | { ok: false; isEmpty: boolean; errorInfo: JsonSyntaxErrorInfo };
