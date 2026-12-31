
import { describe, expect, it } from 'vitest';
import { validateJsonSchema } from '../../../src/core/json';

describe('validateJsonSchema', async () => {
  const validSchema = JSON.stringify({
    type: 'object',
    required: ['name', 'age'],
    properties: {
      name: { type: 'string' },
      age: { type: 'number' },
    },
  });

  it('accepts data that matches the schema', async () => {
    const result = await validateJsonSchema(
      '{"name":"Ada","age":36}',
      validSchema,
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.valid).toBe(true);
      expect(result.data.errorCount).toBe(0);
      expect(result.data.errors).toEqual([]);
    }
  });

  it('rejects data with an incorrect property type', async () => {
    const result = await validateJsonSchema(
      '{"name":"Ada","age":"36"}',
      validSchema,
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.valid).toBe(false);
      expect(result.data.errors[0]?.instancePath).toBe('/age');
      expect(result.data.errors[0]?.keyword).toBe('type');
    }
  });


it('reports the exact path of missing required properties', async () => {
  const result = await validateJsonSchema('{"name":"Ada"}', validSchema);

  expect(result.ok).toBe(true);

  if (result.ok) {
    expect(result.data.valid).toBe(false);

    const requiredError = result.data.errors.find(
      (error) => error.keyword === 'required',
    );

    expect(requiredError?.instancePath).toBe('/age');
  }
});

  it('reports multiple validation errors', async () => {
    const result = await validateJsonSchema(
      '{"name":123,"age":"old"}',
      validSchema,
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.valid).toBe(false);
      expect(result.data.errorCount).toBeGreaterThanOrEqual(2);
    }
  });

it('reports the exact path of unexpected additional properties', async () => {
  const schema = JSON.stringify({
    type: 'object',
    properties: {
      name: { type: 'string' },
    },
    additionalProperties: false,
  });

  const result = await validateJsonSchema(
    '{"name":"Ada","extra":true}',
    schema,
  );

  expect(result.ok).toBe(true);

  if (result.ok) {
    const additionalError = result.data.errors.find(
      (error) => error.keyword === 'additionalProperties',
    );

    expect(additionalError?.instancePath).toBe('/extra');
  }
});


it('escapes special characters in property paths', async () => {
  const schema = JSON.stringify({
    type: 'object',
    properties: {
      'a/b~c': { type: 'string' },
    },
    required: ['a/b~c'],
  });

  const result = await validateJsonSchema('{}', schema);

  expect(result.ok).toBe(true);

  if (result.ok) {
    expect(result.data.valid).toBe(false);
    expect(result.data.errors[0]?.instancePath).toBe('/a~1b~0c');
  }
});


  it('validates nested object properties', async () => {
    const schema = JSON.stringify({
      type: 'object',
      properties: {
        user: {
          type: 'object',
          properties: {
            email: { type: 'string' },
          },
          required: ['email'],
        },
      },
    });

    const result = await validateJsonSchema(
      '{"user":{"email":42}}',
      schema,
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.valid).toBe(false);
      expect(result.data.errors[0]?.instancePath).toBe('/user/email');
    }
  });

  it('validates array items', async () => {
    const schema = JSON.stringify({
      type: 'array',
      items: { type: 'number' },
    });

    const result = await validateJsonSchema('[1,2,"three",4]', schema);

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.valid).toBe(false);
      expect(result.data.errors[0]?.instancePath).toBe('/2');
    }
  });

  it('enforces numeric constraints', async () => {
    const schema = JSON.stringify({
      type: 'object',
      properties: {
        age: { type: 'number', minimum: 18 },
      },
    });

    const result = await validateJsonSchema('{"age":15}', schema);

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.valid).toBe(false);
      expect(result.data.errors[0]?.keyword).toBe('minimum');
    }
  });

  it('accepts a boolean true schema', async () => {
    const result = await validateJsonSchema('{"anything":true}', 'true');

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.valid).toBe(true);
    }
  });

  it('rejects data against a boolean false schema', async () => {
    const result = await validateJsonSchema('{"anything":true}', 'false');

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.valid).toBe(false);
    }
  });

  it('rejects invalid JSON data', async () => {
    const result = await validateJsonSchema('{"name":}', validSchema);

    expect(result.ok).toBe(false);
  });

  it('rejects invalid schema JSON syntax', async () => {
    const result = await validateJsonSchema(
      '{"name":"Ada"}',
      '{"type":}',
    );

    expect(result.ok).toBe(false);
  });

  it('rejects empty data', async () => {
    const result = await validateJsonSchema('', validSchema);

    expect(result.ok).toBe(false);
  });

  it('rejects empty schema', async () => {
    const result = await validateJsonSchema('{"name":"Ada"}', '');

    expect(result.ok).toBe(false);
  });

  it('rejects scalar schema roots', async () => {
    const result = await validateJsonSchema('{"name":"Ada"}', '"string"');

    expect(result.ok).toBe(false);
  });

  it('rejects invalid schema definitions', async () => {
    const schema = JSON.stringify({
      type: 'not-a-real-json-type',
    });

    const result = await validateJsonSchema('{"name":"Ada"}', schema);

    expect(result.ok).toBe(false);
  });

  it('does not coerce data types', async () => {
    const schema = JSON.stringify({ type: 'number' });
    const result = await validateJsonSchema('"42"', schema);

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.valid).toBe(false);
    }
  });

  it('does not mutate input data', async () => {
    const rawData = '{"name":"Ada","extra":true}';
    const schema = JSON.stringify({
      type: 'object',
      properties: {
        name: { type: 'string' },
      },
      additionalProperties: false,
    });

    const result = await validateJsonSchema(rawData, schema);

    expect(rawData).toBe('{"name":"Ada","extra":true}');
    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.valid).toBe(false);
    }
  });
});
