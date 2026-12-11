import { ValidationStrategy } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { ValidatorInput } from "../ValidatorInput";
import type { RangeLimit } from "../types";

export class TimeRequired extends ValidationStrategy<boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class TimeMin extends ValidationStrategy<RangeLimit> {
  readonly errorType = "rangeUnderflow" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class TimeMax extends ValidationStrategy<RangeLimit> {
  readonly errorType = "rangeOverflow" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class TimeStep extends ValidationStrategy<number | string> {
  readonly errorType = "stepMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class TimeValidations extends ValidationsTemplate {
  protected readonly strategies = {
    required: TimeRequired,
    min:      TimeMin,
    max:      TimeMax,
    step:     TimeStep,
  };
}
