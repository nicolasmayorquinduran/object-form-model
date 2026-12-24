import { ValidationStrategy, type StrategiesFor } from "../ValidationStrategy.js";
import { ValidationsTemplate } from "../ValidationsTemplate.js";
import type { RuleConfig } from "../types.js";

/** Rules for a single checkbox (a boolean toggle). */
export interface BooleanRules {
  readonly required?: RuleConfig<boolean>;
}

export class BooleanRequired extends ValidationStrategy<boolean, boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(value: boolean): boolean {
    return !this.parameter || value;
  }
}

export class BooleanValidations extends ValidationsTemplate<BooleanRules, boolean> {
  protected readonly strategies: StrategiesFor<BooleanRules, boolean> = {
    required: BooleanRequired,
  };

  /** Empty when the value is `false`. */
  protected isEmpty(value: boolean): boolean {
    return !value;
  }
}
