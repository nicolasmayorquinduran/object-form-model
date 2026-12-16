import { ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { RuleConfig } from "../types";
import type { ValidatorInput } from "../ValidatorInput";

/** Rules for a single checkbox (a boolean toggle). */
export interface BooleanRules {
  readonly required?: RuleConfig<boolean>;
}

export class BooleanRequired extends ValidationStrategy<boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class BooleanValidations extends ValidationsTemplate<BooleanRules> {
  protected readonly strategies: StrategiesFor<BooleanRules> = {
    required: BooleanRequired,
  };

  /** Empty when `checked === false`. */
  protected isEmpty(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}
