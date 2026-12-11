import { ValidationStrategy } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import { TextRequired, TextMinLength, TextMaxLength } from "./TextValidations";
import type { ValidatorInput } from "../ValidatorInput";

/** Type strategy overridden per subtype — email, tel, url. Pattern is n/a for all. */
export class EmailType extends ValidationStrategy<boolean> {
  readonly errorType = "typeMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class TelType extends ValidationStrategy<boolean> {
  readonly errorType = "typeMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class UrlType extends ValidationStrategy<boolean> {
  readonly errorType = "typeMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

/** Extends TextValidations behaviour: inherits required/minLength/maxLength, overrides type, omits pattern. */
export abstract class SpecificPatternValidations extends ValidationsTemplate {}

export class EmailValidations extends SpecificPatternValidations {
  protected readonly strategies = {
    required:  TextRequired,
    minLength: TextMinLength,
    maxLength: TextMaxLength,
    // type strategy deliberately omitted here — will be in the TypedForm registry
    // pattern is n/a for specific-pattern subtypes
  };
}

export class TelValidations extends SpecificPatternValidations {
  protected readonly strategies = {
    required:  TextRequired,
    minLength: TextMinLength,
    maxLength: TextMaxLength,
  };
}

export class UrlValidations extends SpecificPatternValidations {
  protected readonly strategies = {
    required:  TextRequired,
    minLength: TextMinLength,
    maxLength: TextMaxLength,
  };
}
