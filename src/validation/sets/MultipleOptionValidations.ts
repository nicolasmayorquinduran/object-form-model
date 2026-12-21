import { BuiltInValidationStrategy, ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { MessageRule, RuleConfig, ValidationContext } from "../types";

/** Rules for a multiple select and a checkbox group. `minLength`/`maxLength` count selected items. */
export interface MultipleOptionRules {
  readonly required?: RuleConfig<boolean>;
  readonly minLength?: RuleConfig<number>;
  readonly maxLength?: RuleConfig<number>;
  readonly type?: MessageRule;
}

export class MultipleOptionRequired extends ValidationStrategy<boolean, readonly string[]> {
  readonly errorType = "valueMissing" as const;
  isValid(value: readonly string[]): boolean {
    return !this.parameter || value.length > 0;
  }
}

export class MultipleOptionMinLength extends ValidationStrategy<number, readonly string[]> {
  readonly errorType = "tooShort" as const;
  isValid(value: readonly string[]): boolean {
    return value.length >= this.parameter;
  }
}

export class MultipleOptionMaxLength extends ValidationStrategy<number, readonly string[]> {
  readonly errorType = "tooLong" as const;
  isValid(value: readonly string[]): boolean {
    return value.length <= this.parameter;
  }
}

/** Built in: every selected value is in the context's `available`. */
export class MultipleOptionType extends BuiltInValidationStrategy<readonly string[]> {
  readonly errorType = "typeMismatch" as const;
  isValid(value: readonly string[], { available = [] }: ValidationContext): boolean {
    return value.every((selected) => available.includes(selected));
  }
}

export class MultipleOptionValidations extends ValidationsTemplate<MultipleOptionRules, readonly string[]> {
  protected readonly strategies: StrategiesFor<MultipleOptionRules, readonly string[]> = {
    required: MultipleOptionRequired,
    minLength: MultipleOptionMinLength,
    maxLength: MultipleOptionMaxLength,
    type: MultipleOptionType,
  };

  /** Empty when nothing is selected. */
  protected isEmpty(value: readonly string[]): boolean {
    return value.length === 0;
  }
}
