
export type SqlFormatStyle = 'standard' | 'compact' | 'minify';
export type SqlKeywordCase = 'uppercase' | 'preserve';

export interface SqlFormatOptions {
  style: SqlFormatStyle;
  indentSpaces?: 2 | 4;
  keywordCase?: SqlKeywordCase;
}

export interface SqlFormatResult {
  outputText: string;
  disclaimer: string;
}

type SqlTokenType =
  | 'word'
  | 'string'
  | 'quoted-ident'
  | 'comment-line'
  | 'comment-block'
  | 'punctuation'
  | 'operator';

interface SqlToken {
  type: SqlTokenType;
  value: string;
}

const DISCLAIMER =
  'Formats common SQL syntax by adjusting whitespace and keyword casing. It does not validate SQL syntax, execute queries, or prevent SQL injection. Dialect-specific syntax may not be fully formatted.';

const KEYWORDS = new Set([
  'ALL', 'ALTER', 'AND', 'AS', 'ASC', 'BEGIN', 'BETWEEN', 'BY',
  'CASE', 'CAST', 'COMMIT', 'CREATE', 'CROSS', 'CURRENT_DATE',
  'CURRENT_TIMESTAMP', 'DATABASE', 'DEFAULT', 'DELETE', 'DESC',
  'DISTINCT', 'DROP', 'ELSE', 'END', 'EXCEPT', 'EXISTS', 'FALSE',
  'FETCH', 'FILTER', 'FIRST', 'FOLLOWING', 'FOR', 'FOREIGN', 'FROM',
  'FULL', 'GRANT', 'GROUP', 'HAVING', 'IN', 'INDEX', 'INNER', 'INSERT',
  'INTERSECT', 'INTO', 'IS', 'JOIN', 'KEY', 'LAST', 'LEFT', 'LIKE',
  'LIMIT', 'NOT', 'NULL', 'NULLS', 'OFFSET', 'ON', 'OR', 'ORDER',
  'OUTER', 'OVER', 'PARTITION', 'PRECEDING', 'PRIMARY', 'REFERENCES',
  'RETURNING', 'RIGHT', 'ROLLBACK', 'ROW', 'ROWS', 'SELECT', 'SET',
  'TABLE', 'THEN', 'TOP', 'TRUE', 'UNION', 'UNIQUE', 'UPDATE', 'USING',
  'VALUES', 'WHEN', 'WHERE', 'WITH',
]);

const MULTI_WORD_CLAUSES = [
  'LEFT OUTER JOIN',
  'RIGHT OUTER JOIN',
  'FULL OUTER JOIN',
  'INNER JOIN',
  'LEFT JOIN',
  'RIGHT JOIN',
  'FULL JOIN',
  'CROSS JOIN',
  'GROUP BY',
  'ORDER BY',
  'INSERT INTO',
  'DELETE FROM',
  'UNION ALL',
] as const;

const SINGLE_WORD_CLAUSES = new Set([
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'ON', 'HAVING', 'VALUES',
  'UPDATE', 'SET', 'DELETE', 'LIMIT', 'OFFSET', 'UNION', 'WITH',
  'RETURNING', 'EXCEPT', 'INTERSECT',
]);

const LIST_CLAUSES = new Set([
  'SELECT', 'GROUP BY', 'ORDER BY', 'SET',
]);

const OPERATORS = [
  '#>>', '!~*', '->>', '||/', '<<=', '>>=', '::', ':=', '->', '#>',
  '<=', '>=', '<>', '!=', '||', '&&', '<<', '>>', '!~', '~*',
  '@>', '<@', '?|', '?&', '+=', '-=', '*=', '/=', '%=',
];

function isWordStart(char: string): boolean {
  return /[A-Za-z_]/.test(char);
}

function isWordPart(char: string): boolean {
  return /[A-Za-z0-9_$]/.test(char);
}

function readQuoted(
  input: string,
  start: number,
  quote: string,
): number {
  let index = start + 1;

  while (index < input.length) {
    if (input[index] === quote) {
      if (input[index + 1] === quote) {
        index += 2;
        continue;
      }

      return index + 1;
    }

    if (input[index] === '\\' && index + 1 < input.length) {
      index += 2;
    } else {
      index += 1;
    }
  }

  return input.length;
}

function readBracketIdentifier(input: string, start: number): number {
  let index = start + 1;

  while (index < input.length) {
    if (input[index] === ']') {
      if (input[index + 1] === ']') {
        index += 2;
        continue;
      }

      return index + 1;
    }

    index += 1;
  }

  return input.length;
}

function readDollarQuotedString(
  input: string,
  start: number,
): number | null {
  const match = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(
    input.slice(start),
  );

  if (!match) return null;

  const delimiter = match[0];
  const contentStart = start + delimiter.length;
  const closingIndex = input.indexOf(delimiter, contentStart);

  return closingIndex === -1
    ? input.length
    : closingIndex + delimiter.length;
}

function readBlockComment(input: string, start: number): number {
  let index = start + 2;
  let depth = 1;

  while (index < input.length && depth > 0) {
    if (input.startsWith('/*', index)) {
      depth += 1;
      index += 2;
    } else if (input.startsWith('*/', index)) {
      depth -= 1;
      index += 2;
    } else {
      index += 1;
    }
  }

  return index;
}

function tokenizeSql(input: string): SqlToken[] {
  const tokens: SqlToken[] = [];
  let index = 0;

  while (index < input.length) {
    const char = input[index];
    const next = input[index + 1];

    if (char === undefined) break;

    if (/\s/.test(char)) {
      index += 1;
      continue;
    }

    if (char === '-' && next === '-') {
      const start = index;
      index += 2;

      while (
        index < input.length &&
        input[index] !== '\n' &&
        input[index] !== '\r'
      ) {
        index += 1;
      }

      tokens.push({
        type: 'comment-line',
        value: input.slice(start, index),
      });

      continue;
    }

    if (char === '/' && next === '*') {
      const end = readBlockComment(input, index);

      tokens.push({
        type: 'comment-block',
        value: input.slice(index, end),
      });

      index = end;
      continue;
    }

    if (char === '$') {
      const end = readDollarQuotedString(input, index);

      if (end !== null) {
        tokens.push({
          type: 'string',
          value: input.slice(index, end),
        });

        index = end;
        continue;
      }
    }

    if (
      (char === 'E' || char === 'e' ||
        char === 'N' || char === 'n' ||
        char === 'X' || char === 'x' ||
        char === 'B' || char === 'b') &&
      next === "'"
    ) {
      const end = readQuoted(input, index + 1, "'");

      tokens.push({
        type: 'string',
        value: input.slice(index, end),
      });

      index = end;
      continue;
    }

    if (char === "'") {
      const end = readQuoted(input, index, "'");

      tokens.push({
        type: 'string',
        value: input.slice(index, end),
      });

      index = end;
      continue;
    }

    if (char === '"' || char === '`') {
      const end = readQuoted(input, index, char);

      tokens.push({
        type: 'quoted-ident',
        value: input.slice(index, end),
      });

      index = end;
      continue;
    }

    if (char === '[') {
      const end = readBracketIdentifier(input, index);

      tokens.push({
        type: 'quoted-ident',
        value: input.slice(index, end),
      });

      index = end;
      continue;
    }

    if (isWordStart(char) || /\d/.test(char)) {
      const start = index;
      index += 1;

      while (index < input.length) {
        const current = input[index];

        if (
          current !== undefined &&
          (isWordPart(current) || current === '.')
        ) {
          index += 1;
          continue;
        }

        break;
      }

      tokens.push({
        type: 'word',
        value: input.slice(start, index),
      });

      continue;
    }

    if ('(),;.'.includes(char)) {
      tokens.push({
        type: 'punctuation',
        value: char,
      });

      index += 1;
      continue;
    }

    const operator = OPERATORS.find((candidate) =>
      input.startsWith(candidate, index),
    );

    if (operator) {
      tokens.push({
        type: 'operator',
        value: operator,
      });

      index += operator.length;
      continue;
    }

    tokens.push({
      type: 'operator',
      value: char,
    });

    index += 1;
  }

  return tokens;
}

function formatWord(
  value: string,
  keywordCase: SqlKeywordCase,
): string {
  if (
    keywordCase === 'uppercase' &&
    KEYWORDS.has(value.toUpperCase())
  ) {
    return value.toUpperCase();
  }

  return value;
}

function getClauseAt(
  tokens: SqlToken[],
  index: number,
): { clause: string; length: number } | null {
  for (const phrase of MULTI_WORD_CLAUSES) {
    const words = phrase.split(' ');

    if (
      words.every((word, offset) => {
        const token = tokens[index + offset];

        return (
          token?.type === 'word' &&
          token.value.toUpperCase() === word
        );
      })
    ) {
      return {
        clause: phrase,
        length: words.length,
      };
    }
  }

  const token = tokens[index];

  if (
    token?.type === 'word' &&
    SINGLE_WORD_CLAUSES.has(token.value.toUpperCase())
  ) {
    return {
      clause: token.value.toUpperCase(),
      length: 1,
    };
  }

  return null;
}

function needsMinifySpace(
  previous: SqlToken | undefined,
  current: SqlToken,
): boolean {
  if (!previous) return false;

  if (
    current.value === ',' ||
    current.value === ';' ||
    current.value === ')' ||
    current.value === '.' ||
    current.value === '::'
  ) {
    return false;
  }

  if (
    previous.value === '(' ||
    previous.value === '.' ||
    previous.value === '::'
  ) {
    return false;
  }

  if (current.type === 'comment-block') return true;
  if (previous.type === 'comment-block') return true;

  if (current.value === '(') {
    return (
      previous.type === 'word' &&
      ['IN', 'EXISTS', 'VALUES', 'AS', 'FROM', 'JOIN'].includes(
        previous.value.toUpperCase(),
      )
    );
  }

  if (previous.value === ',') return true;
  if (previous.value === ';') return true;

  if (
    previous.type === 'operator' ||
    current.type === 'operator'
  ) {
    return true;
  }

  if (
    previous.value === ')' &&
    (
      current.type === 'word' ||
      current.type === 'string' ||
      current.type === 'quoted-ident'
    )
  ) {
    return true;
  }

  if (
    previous.type === 'word' ||
    previous.type === 'string' ||
    previous.type === 'quoted-ident'
  ) {
    return (
      current.type === 'word' ||
      current.type === 'string' ||
      current.type === 'quoted-ident'
    );
  }

  return false;
}

function minifyTokens(
  tokens: SqlToken[],
  keywordCase: SqlKeywordCase,
): string {
  const output: string[] = [];
  let previous: SqlToken | undefined;

  for (const token of tokens) {
    const value =
      token.type === 'word'
        ? formatWord(token.value, keywordCase)
        : token.value;

    if (token.type === 'comment-line') {
      if (
        output.length > 0 &&
        !(output[output.length - 1] ?? '').endsWith(' ')
      ) {
        output.push(' ');
      }

      output.push(value, '\n');
      previous = undefined;
      continue;
    }

    if (needsMinifySpace(previous, token)) {
      output.push(' ');
    }

    output.push(value);
    previous = token;
  }

  return output.join('').trim();
}


function formatReadableTokens(
  tokens: SqlToken[],
  options: Required<SqlFormatOptions>,
): string {
  const indentUnit = ' '.repeat(options.indentSpaces);
  const lines: string[] = [];

  let line = '';
  let depth = 0;
  let currentClause = '';
  let previousToken: SqlToken | undefined;
  let listContinuation = false;

  const subqueryStack: boolean[] = [];

  const indentation = (): string =>
    indentUnit.repeat(
      Math.max(0, depth + (listContinuation ? 1 : 0)),
    );

  const flush = () => {
    const trimmed = line.trim();

    if (trimmed) {
      lines.push(`${indentation()}${trimmed}`);
    }

    line = '';
  };

  const append = (value: string, space = true) => {
    if (!line) {
      line = value;
      return;
    }

    if (
      space &&
      !line.endsWith(' ') &&
      !line.endsWith('(') &&
      !line.endsWith('.')
    ) {
      line += ' ';
    }

    line += value;
  };

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];

    if (!token) continue;

    if (token.type === 'comment-line') {
      append(token.value);
      flush();
      previousToken = token;
      continue;
    }

    if (token.type === 'comment-block') {
      append(token.value);
      previousToken = token;
      continue;
    }

    if (token.type === 'punctuation') {
      if (token.value === '(') {
        const next = tokens[index + 1];

        const isSubquery =
          next?.type === 'word' &&
          ['SELECT', 'WITH'].includes(next.value.toUpperCase());

        const needsSpaceBeforeParen =
          previousToken?.type === 'word' &&
          ['IN', 'EXISTS', 'VALUES', 'AS', 'FROM', 'JOIN'].includes(
            previousToken.value.toUpperCase(),
          );

        append('(', needsSpaceBeforeParen);
        subqueryStack.push(isSubquery);

        if (isSubquery) {
          flush();
          depth += 1;
        }

        previousToken = token;
        continue;
      }

      if (token.value === ')') {
        const isSubquery = subqueryStack.pop() ?? false;

        if (isSubquery) {
          flush();
          depth = Math.max(0, depth - 1);
        }

        append(')', false);
        previousToken = token;
        continue;
      }

      if (token.value === ',') {
        append(',', false);

        if (
          options.style === 'standard' &&
          depth === 0 &&
         LIST_CLAUSES.has(currentClause)
        ) {
         flush();
         listContinuation = true;
        }

        previousToken = token;
        continue;
      }

      if (token.value === ';') {
        append(';', false);
        listContinuation = false;
        flush();

        if (
          index < tokens.length - 1 &&
          options.style === 'standard'
        ) {
          lines.push('');
        }

        currentClause = '';
        previousToken = token;
        continue;
      }

      if (token.value === '.') {
        append('.', false);
        previousToken = token;
        continue;
      }
    }

    if (token.type === 'word') {
      const clause = getClauseAt(tokens, index);

      if (clause) {
        flush();
        listContinuation = false;


        const formattedClause = clause.clause
          .split(' ')
          .map((word) => formatWord(word, options.keywordCase))
          .join(' ');

        append(formattedClause, false);
        currentClause = clause.clause;
        index += clause.length - 1;
        previousToken = token;
        continue;
      }

      const upper = token.value.toUpperCase();

      if (
        options.style === 'standard' &&
        currentClause === 'WHERE' &&
        (upper === 'AND' || upper === 'OR')
      ) {
        flush();
      }

      append(formatWord(token.value, options.keywordCase));
      previousToken = token;
      continue;
    }

    append(token.value);
    previousToken = token;
  }

  flush();

  return lines.join('\n').trim();
}


export function formatSqlQuery(
  rawSql: string,
  options: SqlFormatOptions,
): SqlFormatResult {
  if (rawSql.trim() === '') {
    return {
      outputText: '',
      disclaimer: DISCLAIMER,
    };
  }

  const normalizedOptions: Required<SqlFormatOptions> = {
    style: options.style,
    indentSpaces: options.indentSpaces ?? 2,
    keywordCase: options.keywordCase ?? 'uppercase',
  };

  const tokens = tokenizeSql(rawSql);

  const outputText =
    normalizedOptions.style === 'minify'
      ? minifyTokens(tokens, normalizedOptions.keywordCase)
      : formatReadableTokens(tokens, normalizedOptions);

  return {
    outputText,
    disclaimer: DISCLAIMER,
  };
}
