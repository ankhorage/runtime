/***
 * Omits `undefined` object properties from an event payload without mutating the callback value.
 * Array entries, non-plain objects, functions and cyclic references are left in place so binding
 * validation still rejects whatever it cannot serialize. Unchanged values keep their identity.
 */
export function omitUndefinedPayloadProperties(
  payload: Record<string, unknown>,
): Record<string, unknown> {
  return normalizeObject(payload, new Set());
}

/*** Normalizes one plain object or array and returns every other value untouched. */
function normalizeValue(value: unknown, ancestors: ReadonlySet<object>): unknown {
  if (typeof value !== 'object' || value === null || ancestors.has(value)) return value;
  if (Array.isArray(value)) return normalizeArray(value, ancestors);
  return isPlainObject(value) ? normalizeObject(value, ancestors) : value;
}

/*** Normalizes array entries while retaining their count and order. */
function normalizeArray(
  values: readonly unknown[],
  ancestors: ReadonlySet<object>,
): readonly unknown[] {
  const nestedAncestors = new Set(ancestors).add(values);
  const normalized = values.map((value) => normalizeValue(value, nestedAncestors));
  const isChanged = normalized.some((next, index) => !Object.is(next, values.at(index)));
  return isChanged ? normalized : values;
}

/*** Copies an object only when a property is omitted or a nested value changes. */
function normalizeObject(
  record: Record<string, unknown>,
  ancestors: ReadonlySet<object>,
): Record<string, unknown> {
  const nestedAncestors = new Set(ancestors).add(record);
  const entries = Object.entries(record).map(([key, value]) => ({
    key,
    next: normalizeValue(value, nestedAncestors),
    value,
  }));
  if (entries.every(({ next, value }) => value !== undefined && Object.is(next, value))) {
    return record;
  }
  return Object.fromEntries(
    entries.filter(({ value }) => value !== undefined).map(({ key, next }) => [key, next]),
  );
}

/*** Accepts object literals and null-prototype records only. */
function isPlainObject(value: object): value is Record<string, unknown> {
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
