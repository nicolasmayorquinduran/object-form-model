import { BuiltInValidationStrategy, ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { MessageRule, RuleConfig } from "../types";

export interface ColorRules {
  readonly required?: RuleConfig<boolean>;
  readonly type?: MessageRule;
}

export class ColorRequired extends ValidationStrategy<boolean, string> {
  readonly errorType = "valueMissing" as const;
  isValid(_value: string): boolean {
    throw new Error("Not implemented");
  }
}

/** Built in: `#rrggbb`. A color picker cannot produce anything else, but `setValue` can. */
export class ColorType extends BuiltInValidationStrategy<string> {
  readonly errorType = "typeMismatch" as const;
  isValid(_value: string): boolean {
    throw new Error("Not implemented");
  }
}

export class ColorValidations extends ValidationsTemplate<ColorRules, string> {
  protected readonly strategies: StrategiesFor<ColorRules, string> = {
    required: ColorRequired,
    type: ColorType,
  };

  /** Empty when the value is `""`. */
  protected isEmpty(_value: string): boolean {
    throw new Error("Not implemented");
  }
}
