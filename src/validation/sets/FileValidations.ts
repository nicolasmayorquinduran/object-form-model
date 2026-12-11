import { ValidationStrategy } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { ValidatorInput } from "../ValidatorInput";

export class FileRequired extends ValidationStrategy<boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class FilePattern extends ValidationStrategy<string> {
  readonly errorType = "patternMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class FileValidations extends ValidationsTemplate {
  protected readonly strategies = {
    required: FileRequired,
    pattern:  FilePattern,
  };
}
