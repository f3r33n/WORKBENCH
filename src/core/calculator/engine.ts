
import type { CalculatorAngleUnit, OperationResult } from '../common/types';

// Safe local mathematical expression parser.
// Deliberately avoids eval(), Function(), and external dependencies.

export interface CalculatorEvaluateOptions {
  angleUnit: CalculatorAngleUnit;
}

export interface CalculatorEvaluateResult {
  value: number;
  formatted: string;
}

type CalcFunctionName =
  | 'sin'
  | 'cos'
  | 'tan'
  | 'asin'
  | 'acos'
  | 'atan'
  | 'sqrt'
  | 'log'
  | 'ln'
  | 'abs';

type Token =
  | { type: 'number'; value: number }
  | { type: 'constant'; value: number }
  | { type: 'func'; name: CalcFunctionName }
  | { type: 'op'; op: '+' | '-' | '*' | '/' | '^' }
  | { type: 'postfix'; op: '%' | '!' }
  | { type: 'lparen' }
  | { type: 'rparen' };

const NUMBER_PREFIX_REGEX =
  /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/;

const IDENT_PREFIX_REGEX = /^[A-Za-zπ]+/;

const SUPPORTED_FUNCTIONS = new Set<CalcFunctionName>([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sqrt',
  'log',
  'ln',
  'abs',
]);

const MAX_EXPRESSION_LENGTH = 1000;
const MAX_TOKEN_COUNT = 500;

class CalcDomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CalcDomainError';
  }
}

function tokenizeExpression(raw: string): Token[] {
  if (raw.length > MAX_EXPRESSION_LENGTH) {
    throw new CalcDomainError(
      `Expression is too long. Maximum length is ${MAX_EXPRESSION_LENGTH} characters.`,
    );
  }

  const tokens: Token[] = [];
  let i = 0;

  while (i < raw.length) {
    const ch = raw[i]!;

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    const slice = raw.slice(i);

    if (/\d/.test(ch) || (ch === '.' && /\d/.test(raw[i + 1] ?? ''))) {
      const match = NUMBER_PREFIX_REGEX.exec(slice);

      if (!match) {
        throw new CalcDomainError(
          `Invalid number near "${slice.slice(0, 8)}".`,
        );
      }

      const num = Number(match[0]);

      if (!Number.isFinite(num)) {
        throw new CalcDomainError(
          `Numeric literal "${match[0]}" is out of range.`,
        );
      }

      tokens.push({ type: 'number', value: num });
      i += match[0].length;
      continue;
    }

    const identMatch = IDENT_PREFIX_REGEX.exec(slice);

    if (identMatch) {
      const ident = identMatch[0].toLowerCase();

      if (ident === 'pi' || ident === 'π') {
        tokens.push({ type: 'constant', value: Math.PI });
      } else if (ident === 'e') {
        tokens.push({ type: 'constant', value: Math.E });
      } else if (SUPPORTED_FUNCTIONS.has(ident as CalcFunctionName)) {
        tokens.push({
          type: 'func',
          name: ident as CalcFunctionName,
        });
      } else {
        throw new CalcDomainError(
          `Unknown identifier "${identMatch[0]}".`,
        );
      }

      i += identMatch[0].length;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '^') {
      tokens.push({ type: 'op', op: ch });
      i += 1;
      continue;
    }

    if (ch === '*' || ch === '×') {
      tokens.push({ type: 'op', op: '*' });
      i += 1;
      continue;
    }

    if (ch === '/' || ch === '÷') {
      tokens.push({ type: 'op', op: '/' });
      i += 1;
      continue;
    }

    if (ch === '%' || ch === '!') {
      tokens.push({ type: 'postfix', op: ch });
      i += 1;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }

    throw new CalcDomainError(
      `Unsupported character "${ch}" in expression.`,
    );
  }

  if (tokens.length > MAX_TOKEN_COUNT) {
    throw new CalcDomainError(
      `Expression contains too many elements. Maximum is ${MAX_TOKEN_COUNT}.`,
    );
  }

  return tokens;
}

function computeFactorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new CalcDomainError(
      'Factorial (!) requires a whole number between 0 and 170.',
    );
  }

  let result = 1;

  for (let i = 2; i <= n; i += 1) {
    result *= i;
  }

  return result;
}

function evaluateFunction(
  name: CalcFunctionName,
  arg: number,
  angleUnit: CalculatorAngleUnit,
): number {
  const toRadians = (value: number) =>
    angleUnit === 'deg' ? (value * Math.PI) / 180 : value;

  const fromRadians = (value: number) =>
    angleUnit === 'deg' ? (value * 180) / Math.PI : value;

  switch (name) {
    case 'sqrt':
      if (arg < 0) {
        throw new CalcDomainError(
          'Square root is undefined for negative numbers.',
        );
      }
      return Math.sqrt(arg);

    case 'abs':
      return Math.abs(arg);

    case 'log':
      if (arg <= 0) {
        throw new CalcDomainError(
          'Logarithm (log) requires a positive number (> 0).',
        );
      }
      return Math.log10(arg);

    case 'ln':
      if (arg <= 0) {
        throw new CalcDomainError(
          'Natural logarithm (ln) requires a positive number (> 0).',
        );
      }
      return Math.log(arg);

    case 'sin': {
      if (angleUnit === 'deg') {
        const normalized = ((arg % 360) + 360) % 360;

        if (normalized === 0 || normalized === 180) return 0;
        if (normalized === 90) return 1;
        if (normalized === 270) return -1;
      }

      return Math.sin(toRadians(arg));
    }

    case 'cos': {
      if (angleUnit === 'deg') {
        const normalized = ((arg % 360) + 360) % 360;

        if (normalized === 90 || normalized === 270) return 0;
        if (normalized === 0) return 1;
        if (normalized === 180) return -1;
      }

      return Math.cos(toRadians(arg));
    }

    case 'tan': {
      if (angleUnit === 'deg') {
        const normalized = ((arg % 180) + 180) % 180;

        if (normalized === 90) {
          throw new CalcDomainError(
            'Tangent is undefined at odd multiples of 90°.',
          );
        }

        if (normalized === 0) return 0;
      }

      const result = Math.tan(toRadians(arg));

      if (!Number.isFinite(result) || Math.abs(result) > 1e15) {
        throw new CalcDomainError(
          'Tangent approaches infinity at this angle.',
        );
      }

      return result;
    }

    case 'asin':
      if (arg < -1 || arg > 1) {
        throw new CalcDomainError(
          'asin() input must be between -1 and 1.',
        );
      }
      return fromRadians(Math.asin(arg));

    case 'acos':
      if (arg < -1 || arg > 1) {
        throw new CalcDomainError(
          'acos() input must be between -1 and 1.',
        );
      }
      return fromRadians(Math.acos(arg));

    case 'atan':
      return fromRadians(Math.atan(arg));
  }
}

function canStartImplicitMultiply(
  previous: Token,
  next: Token,
): boolean {
  const previousEndsValue =
    previous.type === 'number' ||
    previous.type === 'constant' ||
    previous.type === 'postfix' ||
    previous.type === 'rparen';

  if (!previousEndsValue) return false;

  return (
    next.type === 'number' ||
    next.type === 'constant' ||
    next.type === 'func' ||
    next.type === 'lparen'
  );
}

class ExpressionParser {
  private position = 0;

  constructor(
    private readonly tokens: Token[],
    private readonly angleUnit: CalculatorAngleUnit,
  ) {}

  private peek(): Token | undefined {
    return this.tokens[this.position];
  }

  private consume(): Token {
    const token = this.tokens[this.position];

    if (!token) {
      throw new CalcDomainError('Unexpected end of expression.');
    }

    this.position += 1;
    return token;
  }

  parse(): number {
    const value = this.parseAddSub();

    if (this.position < this.tokens.length) {
      throw new CalcDomainError(
        'Unexpected syntax in expression.',
      );
    }

    return value;
  }

  private parseAddSub(): number {
    let left = this.parseMulDiv();

    while (true) {
      const token = this.peek();

      if (
        token?.type === 'op' &&
        (token.op === '+' || token.op === '-')
      ) {
        this.consume();

        const right = this.parseMulDiv();
        left = token.op === '+' ? left + right : left - right;
      } else {
        break;
      }
    }

    return left;
  }

  private parseMulDiv(): number {
    let left = this.parseSigned();

    while (true) {
      const token = this.peek();
      const previous = this.tokens[this.position - 1];

      if (
        token?.type === 'op' &&
        (token.op === '*' || token.op === '/')
      ) {
        this.consume();

        const right = this.parseSigned();

        if (token.op === '/') {
          if (right === 0) {
            throw new CalcDomainError('Cannot divide by zero.');
          }

          left /= right;
        } else {
          left *= right;
        }
      } else if (
        token &&
        previous &&
        canStartImplicitMultiply(previous, token)
      ) {
        const right = this.parseSigned();
        left *= right;
      } else {
        break;
      }

      if (!Number.isFinite(left)) {
        throw new CalcDomainError(
          'Calculation exceeds the supported numeric range.',
        );
      }
    }

    return left;
  }

  private parseSigned(): number {
    const token = this.peek();

    if (
      token?.type === 'op' &&
      (token.op === '+' || token.op === '-')
    ) {
      this.consume();

      const value = this.parseSigned();
      return token.op === '-' ? -value : value;
    }

    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePostfix();
    const token = this.peek();

    if (token?.type === 'op' && token.op === '^') {
      this.consume();

      const exponent = this.parseSigned();

      if (base === 0 && exponent < 0) {
        throw new CalcDomainError(
          'Cannot raise zero to a negative power (division by zero).',
        );
      }

      const powered = Math.pow(base, exponent);

      if (!Number.isFinite(powered)) {
        throw new CalcDomainError(
          'Exponentiation exceeds the supported numeric range.',
        );
      }

      return powered;
    }

    return base;
  }

  private parsePostfix(): number {
    let value = this.parsePrimary();

    while (true) {
      const token = this.peek();

      if (token?.type === 'postfix') {
        this.consume();

        value =
          token.op === '%'
            ? value / 100
            : computeFactorial(value);

        if (!Number.isFinite(value)) {
          throw new CalcDomainError(
            'Calculation exceeds the supported numeric range.',
          );
        }
      } else {
        break;
      }
    }

    return value;
  }

  private parsePrimary(): number {
    const token = this.peek();

    if (!token) {
      throw new CalcDomainError(
        'Incomplete expression: missing a number or closing parenthesis.',
      );
    }

    if (token.type === 'number' || token.type === 'constant') {
      this.consume();
      return token.value;
    }

    if (token.type === 'func') {
      this.consume();

      if (this.peek()?.type !== 'lparen') {
        throw new CalcDomainError(
          `Function "${token.name}" must be followed by parentheses, e.g. ${token.name}(0).`,
        );
      }

      this.consume();

      const inner = this.parseAddSub();

      if (this.peek()?.type !== 'rparen') {
        throw new CalcDomainError(
          `Missing closing parenthesis ")" for ${token.name}().`,
        );
      }

      this.consume();

      const result = evaluateFunction(
        token.name,
        inner,
        this.angleUnit,
      );

      if (!Number.isFinite(result)) {
        throw new CalcDomainError(
          'Function result exceeds the supported numeric range.',
        );
      }

      return result;
    }

    if (token.type === 'lparen') {
      this.consume();

      const inner = this.parseAddSub();

      if (this.peek()?.type !== 'rparen') {
        throw new CalcDomainError(
          'Mismatched parentheses: missing closing ")".',
        );
      }

      this.consume();
      return inner;
    }

    throw new CalcDomainError(
      'Unexpected operator or token in expression.',
    );
  }
}

export function formatCalculatorNumber(value: number): string {
  if (!Number.isFinite(value)) {
    throw new RangeError(
      'Calculator results must be finite numbers.',
    );
  }

  const cleanZero = value === 0 ? 0 : value;
  const precisionCleaned = Number(cleanZero.toPrecision(12));
  const finalValue = precisionCleaned === 0 ? 0 : precisionCleaned;

  return String(finalValue);
}

export function evaluateCalculatorExpression(
  expression: string,
  options: CalculatorEvaluateOptions = { angleUnit: 'deg' },
): OperationResult<CalculatorEvaluateResult> {
  if (typeof expression !== 'string') {
    return {
      ok: false,
      error: 'Expression must be valid text.',
    };
  }

  if (
    !options ||
    (options.angleUnit !== 'deg' && options.angleUnit !== 'rad')
  ) {
    return {
      ok: false,
      error: 'Angle unit must be either degrees or radians.',
    };
  }

  const trimmed = expression.trim();

  if (trimmed === '') {
    return {
      ok: false,
      error: 'Enter a mathematical expression to calculate.',
    };
  }

  try {
    const tokens = tokenizeExpression(trimmed);

    if (tokens.length === 0) {
      return {
        ok: false,
        error: 'Enter a mathematical expression to calculate.',
      };
    }

    const parser = new ExpressionParser(tokens, options.angleUnit);
    const rawValue = parser.parse();

    if (!Number.isFinite(rawValue)) {
      return {
        ok: false,
        error:
          'Result exceeds finite numeric bounds (overflow or undefined).',
      };
    }

    const value = rawValue === 0 ? 0 : rawValue;

    return {
      ok: true,
      data: {
        value,
        formatted: formatCalculatorNumber(value),
      },
    };
  } catch (error) {
    if (error instanceof CalcDomainError) {
      return {
        ok: false,
        error: error.message,
      };
    }

    return {
      ok: false,
      error:
        'Unable to evaluate expression. Check operators and parentheses.',
    };
  }
}

// Toggle the sign of a trailing number or the complete expression.


export function toggleExpressionSign(expression: string): string {
  const trimmed = expression.trim();

  if (!trimmed) return '-';
  if (trimmed === '-') return '';

  const numberPattern =
    String.raw`(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?`;

  // Undo a negative trailing factorial.
  const negativeFactorial = new RegExp(
    String.raw`\(-\((` + numberPattern + String.raw`!)\)\)$`,
  ).exec(trimmed);

  if (negativeFactorial) {
    return (
      trimmed.slice(0, negativeFactorial.index) +
      negativeFactorial[1]
    );
  }

  // Undo a negative trailing number, including decimal numbers.
  const negativeNumber = new RegExp(
    String.raw`\(-(` + numberPattern + String.raw`)\)$`,
  ).exec(trimmed);

  if (negativeNumber) {
    return (
      trimmed.slice(0, negativeNumber.index) +
      negativeNumber[1]
    );
  }

  // Standalone negative number.
  const standaloneNegative = new RegExp(
    String.raw`^-(` + numberPattern + String.raw`)$`,
  ).exec(trimmed);

  if (standaloneNegative) return standaloneNegative[1]!;

  // Standalone positive number.
  if (new RegExp(String.raw`^${numberPattern}$`).test(trimmed)) {
    return `-${trimmed}`;
  }

  // Trailing factorial operand.
  const factorial = new RegExp(
    String.raw`(` + numberPattern + String.raw`!)$`,
  ).exec(trimmed);

  if (factorial) {
    return `${trimmed.slice(0, factorial.index)}(-(${factorial[1]}))`;
  }

  // Trailing number operand.
  const trailingNumber = new RegExp(
    String.raw`(` + numberPattern + String.raw`)$`,
  ).exec(trimmed);

  if (trailingNumber && trailingNumber.index > 0) {
    return `${trimmed.slice(0, trailingNumber.index)}(-${trailingNumber[1]})`;
  }

  // Toggle a complete negative expression.
  if (trimmed.startsWith('-(') && trimmed.endsWith(')')) {
    return trimmed.slice(2, -1);
  }

  return `-(${trimmed})`;
}
