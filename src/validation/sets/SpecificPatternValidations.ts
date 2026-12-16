import { BuiltInValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { MessageRule } from "../types";
import type { ValidatorInput } from "../ValidatorInput";
import { textStrategies, type TextRules } from "./TextValidations";

/** Text rules plus a built-in `type` check. Used by email and url. */
export interface SpecificPatternRules extends TextRules {
  readonly type?: MessageRule;
}

/** The browser's "valid email address" check (WHATWG HTML), not RFC 5322. */
export class EmailType extends BuiltInValidationStrategy {
  readonly errorType = "typeMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

/** The value parses as an absolute URL. */
export class UrlType extends BuiltInValidationStrategy {
  readonly errorType = "typeMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

/**
 * Text validations plus a built-in `type` check. Reuses `textStrategies` instead of extending
 * TextValidations, because a subclass cannot widen the typed rule keys of its parent.
 */
export abstract class SpecificPatternValidations extends ValidationsTemplate<SpecificPatternRules> {
  /** Empty when `valueAsText === ""`. */
  protected isEmpty(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class EmailValidations extends SpecificPatternValidations {
  protected readonly strategies: StrategiesFor<SpecificPatternRules> = { ...textStrategies, type: EmailType };
}

export class UrlValidations extends SpecificPatternValidations {
  protected readonly strategies: StrategiesFor<SpecificPatternRules> = { ...textStrategies, type: UrlType };
}
