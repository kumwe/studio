export function exactRecord(
  value: unknown,
  keys: readonly string[],
  name: string,
): Record<string, unknown> {
  if (
    value === null ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    throw new TypeError(`${name} must be a plain JSON object.`);
  }
  const record = value as Record<string, unknown>;
  const allowed = new Set(keys);
  const unknown = Object.keys(record).find((key) => !allowed.has(key));
  if (unknown !== undefined) throw new TypeError(`${name} contains unknown member ${unknown}.`);
  return record;
}

export function integer(value: unknown, minimum: number, maximum: number, name: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(`${name} must be an integer from ${minimum} through ${maximum}.`);
  }
  return value;
}

export function optionalEnum<TValue extends string>(
  value: unknown,
  values: readonly TValue[],
  name: string,
): TValue | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !values.some((candidate) => candidate === value)) {
    throw new TypeError(`${name} is not an allowed presentation value.`);
  }
  return value as TValue;
}
