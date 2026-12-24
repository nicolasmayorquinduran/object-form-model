import { BuiltInValidationStrategy, ValidationStrategy, type StrategiesFor } from "../ValidationStrategy.js";
import { ValidationsTemplate } from "../ValidationsTemplate.js";
import type { MessageRule, RuleConfig, ValidationContext } from "../types.js";

/** Rules for a single select and a radio group. */
export interface SingleOptionRules {
  readonly required?: RuleConfig<boolean>;
  readonly type?: MessageRule;
}

export class SingleOptionRequired extends ValidationStrategy<boolean, string> {
  readonly errorType = "valueMissing" as const;
  isValid(value: string): boolean {
    return !this.parameter || value !== "";
  }
}

/** Built in: the selected value is in the context's `available`. */
export class SingleOptionType extends BuiltInValidationStrategy<string> {
  readonly errorType = "typeMismatch" as const;
  isValid(value: string, { available = [] }: ValidationContext): boolean {
    return available.includes(value);
  }
}

export class SingleOptionValidations extends ValidationsTemplate<SingleOptionRules, string> {
  protected readonly strategies: StrategiesFor<SingleOptionRules, string> = {
    required: SingleOptionRequired,
    type: SingleOptionType,
  };

  /** Empty when nothing, or a placeholder with `value=""`, is selected. */
  protected isEmpty(value: string): boolean {
    return value === "";
  }
}
