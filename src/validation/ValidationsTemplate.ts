import type { RulesState, ValidationContext } from "./types";
import type { ValidatorInput } from "./ValidatorInput";
import type { StrategiesFor } from "./ValidationStrategy";

/**
 * The rules of one value family. Holds only static rule configuration; the value is passed to
 * `validate` on each evaluation.
 *
 * Algorithm (browser semantics):
 * 1. `disabled` → every rule `NotApplicable`; overall `NotApplicable`.
 * 2. `required` is always evaluated.
 * 3. When `isEmpty(input)`, every other rule (built-in checks included) is `NotApplicable`.
 * 4. Otherwise each configured rule, and every built-in check, is `Valid` or `Invalid`.
 * 5. Overall result: `Invalid > Valid > NotApplicable > Undefined`.
 *
 * `errorsState` contains only configured rules and built-in checks.
 */
export abstract class ValidationsTemplate<Rules> {
  constructor(protected readonly rules: Rules) {}

  protected abstract readonly strategies: StrategiesFor<Rules>;

  /** Whether the value is empty, as defined for this set's value family. */
  protected abstract isEmpty(input: ValidatorInput): boolean;

  /** Pure: same input and context, same result. */
  validate(_input: ValidatorInput, _context: ValidationContext): RulesState<keyof Rules & string> {
    throw new Error("Not implemented");
  }
}

export type ValidationsConstructor<Rules> = new (rules: Rules) => ValidationsTemplate<Rules>;
