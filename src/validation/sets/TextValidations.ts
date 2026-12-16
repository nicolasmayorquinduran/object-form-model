import { ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { RuleConfig } from "../types";
import type { ValidatorInput } from "../ValidatorInput";

/** Rules for text, search, password, hidden, tel and textarea. */
export interface TextRules {
  readonly required?: RuleConfig<boolean>;
  readonly minLength?: RuleConfig<number>;
  readonly maxLength?: RuleConfig<number>;
  readonly pattern?: RuleConfig<string>;
}

export class TextRequired extends ValidationStrategy<boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class TextMinLength extends ValidationStrategy<number> {
  readonly errorType = "tooShort" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class TextMaxLength extends ValidationStrategy<number> {
  readonly errorType = "tooLong" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

/** The whole value must match, as in the browser. */
export class TextPattern extends ValidationStrategy<string> {
  readonly errorType = "patternMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

/** Shared with SpecificPatternValidations, which adds a built-in `type` check on top. */
export const textStrategies: StrategiesFor<TextRules> = {
  required: TextRequired,
  minLength: TextMinLength,
  maxLength: TextMaxLength,
  pattern: TextPattern,
};

/** Text has no built-in `type` check: every value is a valid string. */
export class TextValidations extends ValidationsTemplate<TextRules> {
  protected readonly strategies = textStrategies;

  /** Empty when `valueAsText === ""`. */
  protected isEmpty(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}
