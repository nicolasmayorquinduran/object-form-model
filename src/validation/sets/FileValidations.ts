import { ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { RuleConfig } from "../types";
import type { ValidatorInput } from "../ValidatorInput";

export interface FileRules {
  readonly required?: RuleConfig<boolean>;
  /**
   * Same syntax as the HTML `accept` attribute ("image/*,.pdf"). The browser only filters the
   * file picker with it; this library validates it.
   */
  readonly accept?: RuleConfig<string>;
  /** Every file name must match. */
  readonly pattern?: RuleConfig<string>;
}

export class FileRequired extends ValidationStrategy<boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

/** Every file's MIME type or extension matches the `accept` list. */
export class FileAccept extends ValidationStrategy<string> {
  readonly errorType = "typeMismatch" as const;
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

export class FileValidations extends ValidationsTemplate<FileRules> {
  protected readonly strategies: StrategiesFor<FileRules> = {
    required: FileRequired,
    accept: FileAccept,
    pattern: FilePattern,
  };

  /** Empty when there are no files, or none of the files has a name. */
  protected isEmpty(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}
