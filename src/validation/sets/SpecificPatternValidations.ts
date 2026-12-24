import { BuiltInValidationStrategy, type StrategiesFor } from "../ValidationStrategy.js";
import { ValidationsTemplate } from "../ValidationsTemplate.js";
import type { MessageRule } from "../types.js";
import { textStrategies, type TextRules } from "./TextValidations.js";

/** Text rules plus a built-in `type` check. Used by email, url and color. */
export interface SpecificPatternRules extends TextRules {
  readonly type?: MessageRule;
}

// From https://html.spec.whatwg.org/multipage/input.html#valid-e-mail-address
const emailPattern =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

/** The browser's "valid email address" check (WHATWG HTML), not RFC 5322. */
export class EmailType extends BuiltInValidationStrategy<string> {
  readonly errorType = "typeMismatch" as const;
  isValid(value: string): boolean {
    return emailPattern.test(value);
  }
}

/** The value parses as an absolute URL. */
export class UrlType extends BuiltInValidationStrategy<string> {
  readonly errorType = "typeMismatch" as const;
  isValid(value: string): boolean {
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  }
}

/** `#rrggbb`. A color picker cannot produce anything else, but `setControlValue` can. */
export class ColorType extends BuiltInValidationStrategy<string> {
  readonly errorType = "typeMismatch" as const;
  isValid(value: string): boolean {
    return /^#[0-9a-f]{6}$/i.test(value);
  }
}

/**
 * Text validations plus a built-in `type` check, which always runs, whether or not a
 * `pattern` is configured. Reuses `textStrategies` instead of extending
 * TextValidations, because a subclass cannot widen the typed rule keys of its parent.
 */
export abstract class SpecificPatternValidations extends ValidationsTemplate<SpecificPatternRules, string> {
  /** Empty when the value is `""`. */
  protected isEmpty(value: string): boolean {
    return value === "";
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
