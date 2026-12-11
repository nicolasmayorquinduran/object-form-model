import { ValidationStrategy } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { ValidatorInput } from "../ValidatorInput";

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

export class MultipleOptionValidations extends ValidationsTemplate {
  protected readonly strategies = {
    required:  MultipleOptionRequired,
    minLength: MultipleOptionMinLength,
    maxLength: MultipleOptionMaxLength,
  };
}
