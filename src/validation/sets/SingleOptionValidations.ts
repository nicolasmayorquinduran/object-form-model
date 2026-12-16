import { BuiltInValidationStrategy, ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { MessageRule, RuleConfig } from "../types";
import type { ValidatorInput } from "../ValidatorInput";

/** Rules for a single select and a radio group. */
export interface SingleOptionRules {
  readonly required?: RuleConfig<boolean>;
  readonly type?: MessageRule;
}

export class SingleOptionRequired extends ValidationStrategy<boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

/** Built in, shared by both option sets: every selected value is in `available`. */
export class OptionsType extends BuiltInValidationStrategy {
  readonly errorType = "typeMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class SingleOptionValidations extends ValidationsTemplate<SingleOptionRules> {
  protected readonly strategies: StrategiesFor<SingleOptionRules> = {
    required: SingleOptionRequired,
    type: OptionsType,
  };

  /** Empty when nothing is selected. */
  protected isEmpty(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}
