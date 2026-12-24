import { ValidationStrategy, type StrategiesFor } from "../ValidationStrategy.js";
import { ValidationsTemplate } from "../ValidationsTemplate.js";
import { compilePattern } from "../pattern.js";
import type { RuleConfig } from "../types.js";

/** Rules for text, search, password, hidden, tel and textarea. */
export interface TextRules {
  readonly required?: RuleConfig<boolean>;
  readonly minLength?: RuleConfig<number>;
  readonly maxLength?: RuleConfig<number>;
  readonly pattern?: RuleConfig<string>;
}

export class TextRequired extends ValidationStrategy<boolean, string> {
  readonly errorType = "valueMissing" as const;
  isValid(value: string): boolean {
    return !this.parameter || value !== "";
  }
}

export class TextMinLength extends ValidationStrategy<number, string> {
  readonly errorType = "tooShort" as const;
  isValid(value: string): boolean {
    return value.length >= this.parameter;
  }
}

export class TextMaxLength extends ValidationStrategy<number, string> {
  readonly errorType = "tooLong" as const;
  isValid(value: string): boolean {
    return value.length <= this.parameter;
  }
}

/** The whole value must match, as in the browser. */
export class TextPattern extends ValidationStrategy<string, string> {
  readonly errorType = "patternMismatch" as const;
  private readonly pattern = compilePattern(this.parameter);

  isValid(value: string): boolean {
    return this.pattern.test(value);
  }
}

/** Shared with SpecificPatternValidations, which adds a built-in `type` check on top. */
export const textStrategies: StrategiesFor<TextRules, string> = {
  required: TextRequired,
  minLength: TextMinLength,
  maxLength: TextMaxLength,
  pattern: TextPattern,
};

/** Text has no built-in `type` check: every value is a valid string. */
export class TextValidations extends ValidationsTemplate<TextRules, string> {
  protected readonly strategies = textStrategies;

  /** Empty when the value is `""`. */
  protected isEmpty(value: string): boolean {
    return value === "";
  }
}
