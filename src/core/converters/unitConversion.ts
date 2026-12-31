
import type { OperationResult } from '../common/types';

export type UnitCategory =
  | 'length'
  | 'mass'
  | 'temperature'
  | 'area'
  | 'volume'
  | 'speed'
  | 'time';

export interface UnitDefinition {
  id: string;
  name: string;
  symbol: string;
  factor: number;
}

type UnitGroup = Record<UnitCategory, readonly UnitDefinition[]>;

const MAX_INPUT_LENGTH = 256;
const ABSOLUTE_ZERO_CELSIUS = -273.15;
const TEMPERATURE_TOLERANCE = 1e-10;

const UNIT_GROUPS: UnitGroup = {
  length: [
    { id: 'mm', name: 'Millimeters', symbol: 'mm', factor: 0.001 },
    { id: 'cm', name: 'Centimeters', symbol: 'cm', factor: 0.01 },
    { id: 'm', name: 'Meters', symbol: 'm', factor: 1 },
    { id: 'km', name: 'Kilometers', symbol: 'km', factor: 1000 },
    { id: 'in', name: 'Inches', symbol: 'in', factor: 0.0254 },
    { id: 'ft', name: 'Feet', symbol: 'ft', factor: 0.3048 },
    { id: 'yd', name: 'Yards', symbol: 'yd', factor: 0.9144 },
    { id: 'mi', name: 'Miles', symbol: 'mi', factor: 1609.344 },
  ],
  mass: [
    { id: 'mg', name: 'Milligrams', symbol: 'mg', factor: 0.000001 },
    { id: 'g', name: 'Grams', symbol: 'g', factor: 0.001 },
    { id: 'kg', name: 'Kilograms', symbol: 'kg', factor: 1 },
    { id: 'tonne', name: 'Metric Tonnes', symbol: 't', factor: 1000 },
    { id: 'oz', name: 'Ounces', symbol: 'oz', factor: 0.028349523125 },
    { id: 'lb', name: 'Pounds', symbol: 'lb', factor: 0.45359237 },
  ],
  temperature: [
    { id: 'c', name: 'Celsius', symbol: '°C', factor: 1 },
    { id: 'f', name: 'Fahrenheit', symbol: '°F', factor: 1 },
    { id: 'k', name: 'Kelvin', symbol: 'K', factor: 1 },
  ],
  area: [
    { id: 'mm2', name: 'Square Millimeters', symbol: 'mm²', factor: 0.000001 },
    { id: 'cm2', name: 'Square Centimeters', symbol: 'cm²', factor: 0.0001 },
    { id: 'm2', name: 'Square Meters', symbol: 'm²', factor: 1 },
    { id: 'km2', name: 'Square Kilometers', symbol: 'km²', factor: 1000000 },
    { id: 'ha', name: 'Hectares', symbol: 'ha', factor: 10000 },
    { id: 'acre', name: 'Acres', symbol: 'ac', factor: 4046.8564224 },
    { id: 'ft2', name: 'Square Feet', symbol: 'ft²', factor: 0.09290304 },
  ],
  volume: [
    { id: 'ml', name: 'Milliliters', symbol: 'mL', factor: 0.001 },
    { id: 'l', name: 'Liters', symbol: 'L', factor: 1 },
    { id: 'm3', name: 'Cubic Meters', symbol: 'm³', factor: 1000 },
    { id: 'tsp', name: 'US Teaspoons', symbol: 'tsp', factor: 0.00492892159375 },
    { id: 'tbsp', name: 'US Tablespoons', symbol: 'tbsp', factor: 0.01478676478125 },
    { id: 'cup', name: 'US Cups', symbol: 'cup', factor: 0.2365882365 },
    { id: 'gal', name: 'US Gallons', symbol: 'gal', factor: 3.785411784 },
  ],
  speed: [
    { id: 'ms', name: 'Meters per Second', symbol: 'm/s', factor: 1 },
    { id: 'kmh', name: 'Kilometers per Hour', symbol: 'km/h', factor: 1 / 3.6 },
    { id: 'mph', name: 'Miles per Hour', symbol: 'mph', factor: 0.44704 },
    { id: 'knot', name: 'Knots', symbol: 'kn', factor: 0.5144444444444445 },
  ],
  time: [
    { id: 'ms', name: 'Milliseconds', symbol: 'ms', factor: 0.001 },
    { id: 's', name: 'Seconds', symbol: 's', factor: 1 },
    { id: 'min', name: 'Minutes', symbol: 'min', factor: 60 },
    { id: 'h', name: 'Hours', symbol: 'h', factor: 3600 },
    { id: 'day', name: 'Days', symbol: 'd', factor: 86400 },
  ],
};

export const UNIT_CATEGORIES: { id: UnitCategory; name: string }[] = [
  { id: 'length', name: 'Length' },
  { id: 'mass', name: 'Mass' },
  { id: 'temperature', name: 'Temperature' },
  { id: 'area', name: 'Area' },
  { id: 'volume', name: 'Volume' },
  { id: 'speed', name: 'Speed' },
  { id: 'time', name: 'Time' },
];

function isUnitCategory(value: unknown): value is UnitCategory {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(UNIT_GROUPS, value)
  );
}

export function getUnitsForCategory(
  category: UnitCategory,
): UnitDefinition[] {
  if (!isUnitCategory(category)) return [];

  // Return copies so callers cannot accidentally mutate shared definitions.
  return UNIT_GROUPS[category].map((unit) => ({ ...unit }));
}

function parseInput(value: string | number): OperationResult<number> {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return { ok: false, error: 'Enter a finite numeric value.' };
    }

    return { ok: true, data: value };
  }

  if (typeof value !== 'string') {
    return { ok: false, error: 'Enter a valid numeric value.' };
  }

  if (value.length > MAX_INPUT_LENGTH) {
    return {
      ok: false,
      error: `Input is too long. Use no more than ${MAX_INPUT_LENGTH} characters.`,
    };
  }

  const trimmed = value.trim();

  if (
    trimmed === '' ||
    !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)
  ) {
    return { ok: false, error: 'Enter a valid numeric value.' };
  }

  const parsed = Number(trimmed);

  if (!Number.isFinite(parsed)) {
    return { ok: false, error: 'The value must be finite.' };
  }

  return { ok: true, data: parsed };
}

function toCelsius(value: number, fromUnit: string): number {
  if (fromUnit === 'c') return value;
  if (fromUnit === 'f') return (value - 32) * (5 / 9);
  return value - 273.15;
}

function fromCelsius(value: number, toUnit: string): number {
  if (toUnit === 'c') return value;
  if (toUnit === 'f') return value * (9 / 5) + 32;
  return value + 273.15;
}

export function convertUnitValue(
  rawValue: string | number,
  category: UnitCategory,
  fromUnit: string,
  toUnit: string,
): OperationResult<number> {
  const parsed = parseInput(rawValue);

  if (!parsed.ok) return parsed;

  if (!isUnitCategory(category)) {
    return { ok: false, error: 'Unsupported conversion category.' };
  }

  const units = UNIT_GROUPS[category];
  const from = units.find((unit) => unit.id === fromUnit);
  const to = units.find((unit) => unit.id === toUnit);

  if (!from || !to) {
    return {
      ok: false,
      error: 'The selected unit is not supported in this category.',
    };
  }

  let result: number;

  if (category === 'temperature') {
    let celsius = toCelsius(parsed.data, fromUnit);

    if (!Number.isFinite(celsius)) {
      return {
        ok: false,
        error: 'The converted temperature is outside the supported numeric range.',
      };
    }

    if (celsius < ABSOLUTE_ZERO_CELSIUS - TEMPERATURE_TOLERANCE) {
      return {
        ok: false,
        error: 'Temperature cannot be below absolute zero (-273.15 °C).',
      };
    }

    // Clamp tiny floating-point deviations at absolute zero.
    if (
      Math.abs(celsius - ABSOLUTE_ZERO_CELSIUS) <=
      TEMPERATURE_TOLERANCE
    ) {
      celsius = ABSOLUTE_ZERO_CELSIUS;
    }

    result = fromCelsius(celsius, toUnit);
  } else {
    result = (parsed.data * from.factor) / to.factor;
  }

  if (!Number.isFinite(result)) {
    return {
      ok: false,
      error: 'The converted result is outside the supported numeric range.',
    };
  }

  // Avoid displaying negative zero.
  if (Object.is(result, -0)) result = 0;

  return { ok: true, data: result };
}
