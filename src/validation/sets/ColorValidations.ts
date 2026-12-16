import { BuiltInValidationStrategy, ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { MessageRule, RuleConfig } from "../types";
import type { ValidatorInput } from "../ValidatorInput";

export interface ColorRules {
  readonly required?: RuleConfig<boolean>;
  readonly pattern?: RuleConfig<string>;
  readonly type?: MessageRule;
}

export class ColorRequired extends ValidationStrategy<boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class ColorPattern extends ValidationStrategy<string> {
  readonly errorType = "patternMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

/** Built in: `#rrggbb`. A color picker cannot produce anything else, but `setValue` can. */
export class ColorType extends BuiltInValidationStrategy {
  readonly errorType = "typeMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class ColorValidations extends ValidationsTemplate<ColorRules> {
  protected readonly strategies: StrategiesFor<ColorRules> = {
    required: ColorRequired,
    pattern: ColorPattern,
    type: ColorType,
  };

  /** Empty when `valueAsText === ""`. */
  protected isEmpty(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}
