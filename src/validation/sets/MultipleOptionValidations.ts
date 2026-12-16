import { ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { MessageRule, RuleConfig } from "../types";
import type { ValidatorInput } from "../ValidatorInput";
import { OptionsType } from "./SingleOptionValidations";

/** Rules for a multiple select and a checkbox group. `minLength`/`maxLength` count selected items. */
export interface MultipleOptionRules {
  readonly required?: RuleConfig<boolean>;
  readonly minLength?: RuleConfig<number>;
  readonly maxLength?: RuleConfig<number>;
  readonly type?: MessageRule;
}

export class MultipleOptionRequired extends ValidationStrategy<boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class MultipleOptionMinLength extends ValidationStrategy<number> {
  readonly errorType = "tooShort" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class MultipleOptionMaxLength extends ValidationStrategy<number> {
  readonly errorType = "tooLong" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class MultipleOptionValidations extends ValidationsTemplate<MultipleOptionRules> {
  protected readonly strategies: StrategiesFor<MultipleOptionRules> = {
    required: MultipleOptionRequired,
    minLength: MultipleOptionMinLength,
    maxLength: MultipleOptionMaxLength,
    type: OptionsType,
  };

  /** Empty when nothing is selected. */
  protected isEmpty(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}
