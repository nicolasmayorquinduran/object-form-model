/**
 * Whether two values have the same content. Lists, maps, plain objects and the library's own objects are compared
 * by what they hold. Functions, and objects that show nothing of what they hold (such as a `File`), are only equal
 * to themselves.
 */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (a instanceof Date && b instanceof Date) return Object.is(a.getTime(), b.getTime());
  if (a instanceof Map && b instanceof Map) {
    return a.size === b.size && [...a].every(([key, value]) => b.has(key) && deepEqual(value, b.get(key)));
  }
  if (a instanceof Set && b instanceof Set) return a.size === b.size && [...a].every((value) => b.has(value));

  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  if (keys.length === 0) return Array.isArray(a) || Object.getPrototypeOf(a) === Object.prototype;
  return keys.every((key) => key in b && deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
}

/** Shallow comparison, so two lists with the same items are the same value. */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
  }
  return Object.is(a, b);
}

/** `changes` over `original`. A key given as `undefined` is removed. */
export function mergeRules<Rules extends object>(original: Rules, changes: Rules): Rules {
  const merged = Object.entries({ ...original, ...changes }).filter(([, rule]) => rule !== undefined);
  return Object.fromEntries(merged) as Rules;
}
