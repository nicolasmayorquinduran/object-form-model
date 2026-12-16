import type { MessageRule, RuleConfig, ValidationType } from "./types";
import type { ValidatorInput } from "./ValidatorInput";

/** A configured rule such as `minLength`. Runs only when it is configured. */
export abstract class ValidationStrategy<Parameter> {
  abstract readonly errorType: ValidationType;

  constructor(protected readonly config: RuleConfig<Parameter>) {}

  get parameter(): Parameter {
    throw new Error("Not implemented");
  }

  get message(): string | undefined {
    throw new Error("Not implemented");
  }

  abstract isValid(input: ValidatorInput): boolean;
}

/** A check implied by the element kind (the `type` rule). Always runs; only its message is configurable. */
export abstract class BuiltInValidationStrategy {
  abstract readonly errorType: ValidationType;

  constructor(protected readonly config: MessageRule = {}) {}

  get message(): string | undefined {
    throw new Error("Not implemented");
  }

  abstract isValid(input: ValidatorInput): boolean;
}

export type ValidationStrategyConstructor<Parameter> = new (
  config: RuleConfig<Parameter>,
) => ValidationStrategy<Parameter>;

export type BuiltInStrategyConstructor = new (config?: MessageRule) => BuiltInValidationStrategy;

/**
 * The strategy for every rule key of a set. A key configured with a `RuleConfig<P>` needs a
 * strategy that takes `P`; a key configured with a `MessageRule` needs a built-in strategy.
 */
export type StrategiesFor<Rules> = {
  readonly [K in keyof Rules]-?: NonNullable<Rules[K]> extends RuleConfig<infer Parameter>
    ? ValidationStrategyConstructor<Parameter>
    : BuiltInStrategyConstructor;
};
