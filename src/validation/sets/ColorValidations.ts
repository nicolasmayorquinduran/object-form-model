import { ValidationStrategy } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { ValidatorInput } from "../ValidatorInput";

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

export class ColorValidations extends ValidationsTemplate {
  protected readonly strategies = {
    required: ColorRequired,
    pattern:  ColorPattern,
  };
}
