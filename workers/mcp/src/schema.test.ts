import { describe, expect, test } from 'bun:test';
import { type JsonSchema, validate } from './schema';

const schema: JsonSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', pattern: '^[0-9]+$' },
    limit: { type: 'integer', minimum: 1, maximum: 20, default: 5 },
    size: { type: 'string', enum: ['small', 'large'] },
    ids: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 2 },
    flag: { type: 'boolean' },
  },
  required: ['id'],
  additionalProperties: false,
};

describe('validate', () => {
  test('fills defaults and trims strings', () => {
    expect(validate(schema, { id: ' 12 ' })).toEqual({ ok: true, value: { id: '12', limit: 5 } });
  });

  test.each([
    [{}, 'arguments.id is required'],
    [{ id: 'x1' }, 'unexpected format'],
    [{ id: '1', limit: 2.5 }, 'whole number'],
    [{ id: '1', limit: 21 }, 'at most 20'],
    [{ id: '1', limit: '3' }, 'must be a number'],
    [{ id: '1', size: 'huge' }, 'one of small, large'],
    [{ id: '1', ids: [] }, 'at least 1'],
    [{ id: '1', ids: ['a', 'b', 'c'] }, 'at most 2'],
    [{ id: '1', ids: [1] }, 'arguments.ids[0] must be a string'],
    [{ id: '1', flag: 'yes' }, 'true or false'],
    [{ id: '1', extra: 1 }, 'unknown argument "extra"'],
    ['nope', 'must be an object'],
  ])('rejects %j', (input, message) => {
    const result = validate(schema, input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain(message);
  });

  test('null counts as missing', () => {
    expect(validate(schema, { id: '1', limit: null })).toEqual({ ok: true, value: { id: '1', limit: 5 } });
  });
});
