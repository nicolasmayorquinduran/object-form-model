import { ValidationStrategy } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { ValidatorInput } from "../ValidatorInput";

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

export class TextType extends ValidationStrategy<boolean> {
  readonly errorType = "typeMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class TextPattern extends ValidationStrategy<string> {
  readonly errorType = "patternMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class TextValidations extends ValidationsTemplate {
  protected readonly strategies = {
    required:  TextRequired,
    minLength: TextMinLength,
    maxLength: TextMaxLength,
    pattern:   TextPattern,
  };
}
