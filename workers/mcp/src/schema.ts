/**
 * The subset of JSON Schema the tools use, and a validator for it. One definition serves both
 * `tools/list` (sent to clients as is) and argument checking, so the two can't drift. Defaults are
 * filled in; unknown properties are refused so a misspelt argument isn't silently ignored.
 */
export interface JsonSchema {
  type?: 'object' | 'string' | 'number' | 'integer' | 'boolean' | 'array';
  description?: string;
  properties?: Record<string, JsonSchema>;
  required?: readonly string[];
  additionalProperties?: boolean;
  items?: JsonSchema;
  enum?: readonly string[];
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  minItems?: number;
  maxItems?: number;
  default?: unknown;
}

export type Validated = { ok: true; value: unknown } | { ok: false; error: string };

const fail = (error: string): Validated => ({ ok: false, error });
const typeOf = (value: unknown) => (value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value);

export function validate(schema: JsonSchema, value: unknown, path = 'arguments'): Validated {
  switch (schema.type) {
    case 'object': {
      if (typeOf(value) !== 'object') return fail(`${path} must be an object`);
      const input = value as Record<string, unknown>;
      const out: Record<string, unknown> = {};
      const properties = schema.properties ?? {};
      if (schema.additionalProperties === false) {
        const unknown = Object.keys(input).filter((key) => !(key in properties));
        if (unknown.length > 0) return fail(`${path}: unknown argument ${unknown.map((key) => `"${key}"`).join(', ')}; expected ${Object.keys(properties).join(', ')}`);
      }
      for (const [key, property] of Object.entries(properties)) {
        if (input[key] === undefined || input[key] === null) {
          if (schema.required?.includes(key)) return fail(`${path}.${key} is required`);
          if (property.default !== undefined) out[key] = property.default;
          continue;
        }
        const result = validate(property, input[key], `${path}.${key}`);
        if (!result.ok) return result;
        out[key] = result.value;
      }
      return { ok: true, value: out };
    }
    case 'array': {
      if (!Array.isArray(value)) return fail(`${path} must be an array`);
      if (schema.minItems !== undefined && value.length < schema.minItems) return fail(`${path} needs at least ${schema.minItems} item(s)`);
      if (schema.maxItems !== undefined && value.length > schema.maxItems) return fail(`${path} takes at most ${schema.maxItems} item(s)`);
      const out: unknown[] = [];
      for (const [index, item] of value.entries()) {
        const result = schema.items ? validate(schema.items, item, `${path}[${index}]`) : { ok: true as const, value: item };
        if (!result.ok) return result;
        out.push(result.value);
      }
      return { ok: true, value: out };
    }
    case 'string': {
      if (typeof value !== 'string') return fail(`${path} must be a string`);
      const text = value.trim();
      if (schema.minLength !== undefined && text.length < schema.minLength) return fail(`${path} must not be empty`);
      if (schema.maxLength !== undefined && text.length > schema.maxLength) return fail(`${path} is longer than ${schema.maxLength} characters`);
      if (schema.pattern !== undefined && !new RegExp(schema.pattern, 'u').test(text)) return fail(`${path} has an unexpected format`);
      if (schema.enum && !schema.enum.includes(text)) return fail(`${path} must be one of ${schema.enum.join(', ')}`);
      return { ok: true, value: text };
    }
    case 'number':
    case 'integer': {
      if (typeof value !== 'number' || !Number.isFinite(value)) return fail(`${path} must be a number`);
      if (schema.type === 'integer' && !Number.isInteger(value)) return fail(`${path} must be a whole number`);
      if (schema.minimum !== undefined && value < schema.minimum) return fail(`${path} must be at least ${schema.minimum}`);
      if (schema.maximum !== undefined && value > schema.maximum) return fail(`${path} must be at most ${schema.maximum}`);
      return { ok: true, value };
    }
    case 'boolean':
      return typeof value === 'boolean' ? { ok: true, value } : fail(`${path} must be true or false`);
    default:
      return { ok: true, value };
  }
}
