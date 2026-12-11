import { ValidationStrategy } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { ValidatorInput } from "../ValidatorInput";
import type { RangeLimit } from "../types";

export class NumberRequired extends ValidationStrategy<boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class NumberMin extends ValidationStrategy<RangeLimit> {
  readonly errorType = "rangeUnderflow" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class NumberMax extends ValidationStrategy<RangeLimit> {
  readonly errorType = "rangeOverflow" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class NumberStep extends ValidationStrategy<number | string> {
  readonly errorType = "stepMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class NumberPattern extends ValidationStrategy<string> {
  readonly errorType = "patternMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class NumberValidations extends ValidationsTemplate {
  protected readonly strategies = {
    required: NumberRequired,
    min:      NumberMin,
    max:      NumberMax,
    step:     NumberStep,
    pattern:  NumberPattern,
  };
}
