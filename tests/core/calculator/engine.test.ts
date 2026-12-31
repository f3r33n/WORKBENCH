import { describe, expect, it } from 'vitest';
import {
  evaluateCalculatorExpression,
  toggleExpressionSign,
} from '../../../src/core/calculator';

describe('Calculator Safe Expression Engine', () => {
  it('handles basic arithmetic, decimal precision, parentheses, and percentage', () => {
    const add = evaluateCalculatorExpression('0.1 + 0.2');
    expect(add.ok).toBe(true);
    if (add.ok) expect(add.data.formatted).toBe('0.3');

    const precedence = evaluateCalculatorExpression('(12 + 8) * 3 - 10 / 2');
    expect(precedence.ok).toBe(true);
    if (precedence.ok) expect(precedence.data.value).toBe(55);

    const pct = evaluateCalculatorExpression('200 * 15%');
    expect(pct.ok).toBe(true);
    if (pct.ok) expect(pct.data.value).toBe(30);

    const implicit = evaluateCalculatorExpression('2(3 + 4) + 3pi');
    expect(implicit.ok).toBe(true);
    if (implicit.ok) {
      expect(implicit.data.value).toBeCloseTo(14 + 3 * Math.PI, 10);
    }
  });

  it('evaluates scientific functions, exponents, factorials, and DEG vs RAD modes', () => {
    const pow = evaluateCalculatorExpression('2^3^2');
    expect(pow.ok).toBe(true);
    if (pow.ok) expect(pow.data.value).toBe(512);

    const negPow = evaluateCalculatorExpression('-3^2');
    expect(negPow.ok).toBe(true);
    if (negPow.ok) expect(negPow.data.value).toBe(-9);

    const parenNegPow = evaluateCalculatorExpression('(-3)^2');
    expect(parenNegPow.ok).toBe(true);
    if (parenNegPow.ok) expect(parenNegPow.data.value).toBe(9);

    const fact = evaluateCalculatorExpression('5! + sqrt(81)');
    expect(fact.ok).toBe(true);
    if (fact.ok) expect(fact.data.value).toBe(129);

    const logs = evaluateCalculatorExpression('log(1000) + ln(e^2)');
    expect(logs.ok).toBe(true);
    if (logs.ok) expect(logs.data.formatted).toBe('5');

    const sinDeg = evaluateCalculatorExpression('sin(30)', { angleUnit: 'deg' });
    expect(sinDeg.ok).toBe(true);
    if (sinDeg.ok) expect(sinDeg.data.formatted).toBe('0.5');

    const cosDeg90 = evaluateCalculatorExpression('cos(90)', { angleUnit: 'deg' });
    expect(cosDeg90.ok).toBe(true);
    if (cosDeg90.ok) expect(cosDeg90.data.formatted).toBe('0');

    const sinRad = evaluateCalculatorExpression('sin(pi / 2)', { angleUnit: 'rad' });
    expect(sinRad.ok).toBe(true);
    if (sinRad.ok) expect(sinRad.data.formatted).toBe('1');

    const invDeg = evaluateCalculatorExpression('asin(0.5) + acos(0.5) + atan(1)', {
      angleUnit: 'deg',
    });
    expect(invDeg.ok).toBe(true);
    if (invDeg.ok) expect(invDeg.data.formatted).toBe('135');
  });

  it('rejects division by zero, mismatched parens, domain violations, and unsafe characters', () => {
    expect(evaluateCalculatorExpression('').ok).toBe(false);
    expect(evaluateCalculatorExpression('10 / 0').ok).toBe(false);
    expect(evaluateCalculatorExpression('10 / (5 - 5)').ok).toBe(false);
    expect(evaluateCalculatorExpression('0^-2').ok).toBe(false);
    expect(evaluateCalculatorExpression('(2 + 3').ok).toBe(false);
    expect(evaluateCalculatorExpression('sqrt(-4)').ok).toBe(false);
    expect(evaluateCalculatorExpression('ln(0)').ok).toBe(false);
    expect(evaluateCalculatorExpression('asin(2)').ok).toBe(false);
    expect(evaluateCalculatorExpression('(-3)!').ok).toBe(false);
    expect(evaluateCalculatorExpression('2.5!').ok).toBe(false);
    expect(evaluateCalculatorExpression('tan(90)', { angleUnit: 'deg' }).ok).toBe(false);
    expect(evaluateCalculatorExpression('alert(1)').ok).toBe(false);
  });

  it('toggles sign cleanly on standalone and trailing numbers', () => {
    expect(toggleExpressionSign('42')).toBe('-42');
    expect(toggleExpressionSign('-42')).toBe('42');
    expect(toggleExpressionSign('10 + 5')).toBe('10 + (-5)');
    expect(toggleExpressionSign('10 + (-5)')).toBe('10 + 5');
  });
});
