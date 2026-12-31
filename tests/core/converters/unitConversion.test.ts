import { describe, expect, it } from 'vitest';
import {
  convertUnitValue,
  getUnitsForCategory,
  UNIT_CATEGORIES,
  type UnitCategory,
} from '../../../src/core/converters';

describe('Unit Conversion Calculator', () => {
  it('exposes all seven supported categories', () => {
    expect(UNIT_CATEGORIES.map((category) => category.id)).toEqual([
      'length',
      'mass',
      'temperature',
      'area',
      'volume',
      'speed',
      'time',
    ]);
  });

  it('provides units for every category', () => {
    for (const category of UNIT_CATEGORIES) {
      expect(getUnitsForCategory(category.id).length).toBeGreaterThan(0);
    }
  });

  it('converts length correctly', () => {
    expect(convertUnitValue('1', 'length', 'km', 'm')).toEqual({
      ok: true,
      data: 1000,
    });

    const inchesToCm = convertUnitValue('12', 'length', 'in', 'cm');

    expect(inchesToCm.ok).toBe(true);
    if (inchesToCm.ok) {
      expect(inchesToCm.data).toBeCloseTo(30.48, 10);
    }
  });

  it('converts mass correctly', () => {
    expect(convertUnitValue('1', 'mass', 'kg', 'g')).toEqual({
      ok: true,
      data: 1000,
    });

    expect(convertUnitValue('1', 'mass', 'lb', 'kg')).toMatchObject({
      ok: true,
      data: 0.45359237,
    });
  });

  it('converts temperatures in both directions', () => {
    expect(convertUnitValue('0', 'temperature', 'c', 'f')).toEqual({
      ok: true,
      data: 32,
    });

    expect(convertUnitValue('32', 'temperature', 'f', 'c')).toEqual({
      ok: true,
      data: 0,
    });

    expect(convertUnitValue('0', 'temperature', 'c', 'k')).toEqual({
      ok: true,
      data: 273.15,
    });

    expect(convertUnitValue('273.15', 'temperature', 'k', 'c')).toEqual({
      ok: true,
      data: 0,
    });
  });

  it('rejects temperatures below absolute zero', () => {
    expect(convertUnitValue('-273.16', 'temperature', 'c', 'k').ok).toBe(false);
    expect(convertUnitValue('-459.68', 'temperature', 'f', 'c').ok).toBe(false);
    expect(convertUnitValue('-0.01', 'temperature', 'k', 'c').ok).toBe(false);
  });

  it('accepts absolute zero in all temperature scales', () => {
    expect(convertUnitValue('-273.15', 'temperature', 'c', 'k')).toEqual({
      ok: true,
      data: 0,
    });

    expect(convertUnitValue('-459.67', 'temperature', 'f', 'k').ok).toBe(true);
    expect(convertUnitValue('0', 'temperature', 'k', 'c')).toEqual({
      ok: true,
      data: -273.15,
    });
  });

  it('converts area correctly', () => {
    expect(convertUnitValue('1', 'area', 'km2', 'm2')).toEqual({
      ok: true,
      data: 1000000,
    });
  });

  it('converts volume using US customary units', () => {
    expect(convertUnitValue('1', 'volume', 'l', 'ml')).toEqual({
      ok: true,
      data: 1000,
    });

    expect(convertUnitValue('1', 'volume', 'gal', 'l')).toMatchObject({
      ok: true,
      data: 3.785411784,
    });
  });

  it('converts speed correctly', () => {
    expect(convertUnitValue('36', 'speed', 'kmh', 'ms')).toEqual({
      ok: true,
      data: 10,
    });
  });

  it('converts time correctly', () => {
    expect(convertUnitValue('2', 'time', 'h', 'min')).toEqual({
      ok: true,
      data: 120,
    });
  });

  it('returns the original value when converting between identical units', () => {
    expect(convertUnitValue('42.5', 'length', 'm', 'm')).toEqual({
      ok: true,
      data: 42.5,
    });
  });

  it('rejects empty and malformed input', () => {
    expect(convertUnitValue('', 'length', 'm', 'km').ok).toBe(false);
    expect(convertUnitValue('abc', 'length', 'm', 'km').ok).toBe(false);
    expect(convertUnitValue('1.2.3', 'length', 'm', 'km').ok).toBe(false);
  });

  it('rejects non-finite values and overflow', () => {
    expect(convertUnitValue(Infinity, 'length', 'm', 'km').ok).toBe(false);
    expect(convertUnitValue('1e999', 'length', 'm', 'km').ok).toBe(false);
    expect(convertUnitValue('1e308', 'length', 'km', 'mm').ok).toBe(false);
  });

  it('rejects units that do not belong to the selected category', () => {
    expect(convertUnitValue('1', 'length', 'kg', 'm').ok).toBe(false);
    expect(convertUnitValue('1', 'temperature', 'm', 'km').ok).toBe(false);
  });

  it('accepts scientific notation and signed values', () => {
    expect(convertUnitValue('1.5e2', 'length', 'm', 'cm')).toEqual({
      ok: true,
      data: 15000,
    });

    expect(convertUnitValue('-5', 'temperature', 'c', 'f')).toMatchObject({
      ok: true,
      data: 23,
    });
  });

  it('normalizes negative zero', () => {
    expect(convertUnitValue('-0', 'length', 'm', 'km')).toEqual({
      ok: true,
      data: 0,
    });
  });

  it('rejects excessively long input', () => {
    expect(
      convertUnitValue('1'.repeat(257), 'length', 'm', 'km'),
    ).toMatchObject({ ok: false });
  });

  it('rejects invalid runtime input types safely', () => {
    expect(
      convertUnitValue(null as unknown as string, 'length', 'm', 'km').ok,
    ).toBe(false);
  });

  it('rejects unsupported runtime categories safely', () => {
    expect(
      convertUnitValue(
        '1',
        'unsupported' as UnitCategory,
        'm',
        'km',
      ).ok,
    ).toBe(false);

    expect(
      getUnitsForCategory('unsupported' as UnitCategory),
    ).toEqual([]);
  });

  it('does not allow callers to mutate shared unit definitions', () => {
    const first = getUnitsForCategory('length');
    first[0]!.name = 'Changed';

    const second = getUnitsForCategory('length');
    expect(second[0]!.name).toBe('Millimeters');
  });

  it('handles identical temperature units', () => {
    expect(convertUnitValue('25', 'temperature', 'c', 'c')).toEqual({
      ok: true,
      data: 25,
    });
  });

  it('handles the absolute-zero boundary consistently', () => {
    expect(
      convertUnitValue('-273.15000000005', 'temperature', 'c', 'k').ok,
    ).toBe(true);

    expect(
      convertUnitValue('-273.150000001', 'temperature', 'c', 'k').ok,
    ).toBe(false);
  });

});
