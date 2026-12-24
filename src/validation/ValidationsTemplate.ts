import { ValidationResultEnum, type ErrorState, type RulesState, type ValidationContext } from "./types.js";
import type { BuiltInValidationStrategy, StrategiesFor, ValidationStrategy } from "./ValidationStrategy.js";

/**
 * The rules of one value family, validating one `Value` type. Holds only static rule
 * configuration; the control passes its value to `validate` on each evaluation.
 *
 * Algorithm (browser semantics):
 * 1. `disabled` → every rule `NotApplicable`; overall `NotApplicable`.
 * 2. `required` is always evaluated.
 * 3. When `isEmpty(value)`, every other rule (built-in checks included) is `NotApplicable`.
 * 4. With `badInput` there is no readable value to check: only `required` (which passes) and `type`
 *    (which fails) are evaluated, and every other rule is `NotApplicable`.
 * 5. Otherwise each configured rule, and every built-in check, is `Valid` or `Invalid`.
 * 6. Overall result: `Invalid > Valid > NotApplicable`.
 *
 * `errorsState` contains only configured rules and built-in checks.
 */
export abstract class ValidationsTemplate<Rules, Value> {
  constructor(protected readonly rules: Rules) {}

  protected abstract readonly strategies: StrategiesFor<Rules, Value>;

  /** Whether the value is empty, as defined for this set's value family. */
  protected abstract isEmpty(value: Value, context: ValidationContext): boolean;

  /** Pure: same value and context, same result. */
  validate(value: Value, context: ValidationContext): RulesState<keyof Rules & string> {
    type Key = keyof Rules & string;
    type AnyStrategy = ValidationStrategy<unknown, Value, Rules> | BuiltInValidationStrategy<Value>;
    const strategies = this.strategies as unknown as Record<Key, new (config?: unknown) => AnyStrategy>;
    const isEmpty = this.isEmpty(value, context);
    const errorsState: Partial<Record<Key, ErrorState>> = {};

    for (const key of Object.keys(strategies) as Key[]) {
      const config = this.rules[key];
      // `type` is the only built-in check: it runs even when it isn't configured.
      if (config === undefined && key !== "type") continue;
      const strategy = new strategies[key](config);
      const isReadable = key === "type" || !context.badInput;
      const applies = !context.disabled && (key === "required" || (!isEmpty && isReadable));
      const result = !applies
        ? ValidationResultEnum.NotApplicable
        : strategy.isValid(value, context, this.rules)
          ? ValidationResultEnum.Valid
          : ValidationResultEnum.Invalid;
      errorsState[key] = { type: strategy.errorType, result, message: strategy.message };
    }

    const results = (Object.values(errorsState) as ErrorState[]).map((e) => e.result);
    return { result: context.disabled ? ValidationResultEnum.NotApplicable : combineResults(results), errorsState };
  }
}

/** `Invalid > Valid > NotApplicable`. With no results to combine, `NotApplicable`. */
export function combineResults(results: readonly ValidationResultEnum[]): ValidationResultEnum {
  const { Invalid, Valid, NotApplicable } = ValidationResultEnum;
  return [Invalid, Valid].find((result) => results.includes(result)) ?? NotApplicable;
}

export type ValidationsConstructor<Rules, Value> = new (rules: Rules) => ValidationsTemplate<Rules, Value>;
