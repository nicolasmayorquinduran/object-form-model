import { BuiltInValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { MessageRule } from "../types";
import { textStrategies, type TextRules } from "./TextValidations";

/** Text rules plus a built-in `type` check. Used by email, url and color. */
export interface SpecificPatternRules extends TextRules {
  readonly type?: MessageRule;
}

/** The browser's "valid email address" check (WHATWG HTML), not RFC 5322. */
export class EmailType extends BuiltInValidationStrategy<string> {
  readonly errorType = "typeMismatch" as const;
  isValid(_value: string): boolean {
    throw new Error("Not implemented");
  }
}

/** The value parses as an absolute URL. */
export class UrlType extends BuiltInValidationStrategy<string> {
  readonly errorType = "typeMismatch" as const;
  isValid(_value: string): boolean {
    throw new Error("Not implemented");
  }
}

/** `#rrggbb`. A color picker cannot produce anything else, but `setControlValue` can. */
export class ColorType extends BuiltInValidationStrategy<string> {
  readonly errorType = "typeMismatch" as const;
  isValid(_value: string): boolean {
    throw new Error("Not implemented");
  }
}

/**
 * Text validations plus a built-in `type` check, which always runs, whether or not a
 * `pattern` is configured. Reuses `textStrategies` instead of extending
 * TextValidations, because a subclass cannot widen the typed rule keys of its parent.
 */
export abstract class SpecificPatternValidations extends ValidationsTemplate<SpecificPatternRules, string> {
  /** Empty when the value is `""`. */
  protected isEmpty(_value: string): boolean {
    throw new Error("Not implemented");
  }
}

export class EmailValidations extends SpecificPatternValidations {
  protected readonly strategies: StrategiesFor<SpecificPatternRules, string> = { ...textStrategies, type: EmailType };
}

export class UrlValidations extends SpecificPatternValidations {
  protected readonly strategies: StrategiesFor<SpecificPatternRules, string> = { ...textStrategies, type: UrlType };
}

export class ColorValidations extends SpecificPatternValidations {
  protected readonly strategies: StrategiesFor<SpecificPatternRules, string> = { ...textStrategies, type: ColorType };
}
