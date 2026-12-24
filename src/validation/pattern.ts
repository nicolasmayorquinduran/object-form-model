import { InvalidPatternError } from "../errors.js";

/**
 * Compiles a `pattern` rule like the browser does: with the `v` flag, and matching the whole text.
 * Throws `InvalidPatternError` when it is not a regular expression.
 */
export function compilePattern(pattern: string): RegExp {
  try {
    new RegExp(pattern, "v"); // on its own first: "a)(b" would only look right inside the group
    return new RegExp(`^(?:${pattern})$`, "v");
  } catch {
    throw new InvalidPatternError(pattern);
  }
}
