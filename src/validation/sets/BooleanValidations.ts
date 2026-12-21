import { ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { RuleConfig } from "../types";

/** Rules for a single checkbox (a boolean toggle). */
export interface BooleanRules {
  readonly required?: RuleConfig<boolean>;
}

export class BooleanRequired extends ValidationStrategy<boolean, boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(_value: boolean): boolean {
    throw new Error("Not implemented");
  }
}

export class BooleanValidations extends ValidationsTemplate<BooleanRules, boolean> {
  protected readonly strategies: StrategiesFor<BooleanRules, boolean> = {
    required: BooleanRequired,
  };

  /** Empty when the value is `false`. */
  protected isEmpty(_value: boolean): boolean {
    throw new Error("Not implemented");
  }
}
