import type { MessageRule, RuleConfig, ValidationContext, ValidationType } from "./types";

/**
 * A configured rule such as `minLength`. Runs only when it is configured. `Value` is what its
 * validation set validates: a `string` for text, a `boolean` for a checkbox, and so on.
 */
export abstract class ValidationStrategy<Parameter, Value> {
  abstract readonly errorType: ValidationType;

  constructor(protected readonly config: RuleConfig<Parameter>) {}

  get parameter(): Parameter {
    return this.config.parameter;
  }

  get message(): string | undefined {
    return this.config.message;
  }

  abstract isValid(value: Value, context: ValidationContext): boolean;
}

/** A check implied by the element kind (the `type` rule). Always runs; only its message is configurable. */
export abstract class BuiltInValidationStrategy<Value> {
  abstract readonly errorType: ValidationType;

  constructor(protected readonly config: MessageRule = {}) {}

  get message(): string | undefined {
    return this.config.message;
  }

  abstract isValid(value: Value, context: ValidationContext): boolean;
}

export type ValidationStrategyConstructor<Parameter, Value> = new (
  config: RuleConfig<Parameter>,
) => ValidationStrategy<Parameter, Value>;

export type BuiltInStrategyConstructor<Value> = new (config?: MessageRule) => BuiltInValidationStrategy<Value>;

/**
 * The strategy for every rule key of a set, all validating the same `Value`. A key configured with
 * a `RuleConfig<P>` needs a strategy that takes `P`; a key configured with a `MessageRule` needs a
 * built-in strategy.
 */
export type StrategiesFor<Rules, Value> = {
  readonly [K in keyof Rules]-?: NonNullable<Rules[K]> extends RuleConfig<infer Parameter>
    ? ValidationStrategyConstructor<Parameter, Value>
    : BuiltInStrategyConstructor<Value>;
};
