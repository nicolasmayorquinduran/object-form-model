import { BuiltInValidationStrategy, ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { MessageRule, RuleConfig } from "../types";
import type { ValidatorInput } from "../ValidatorInput";

/** Rules for number and range. Range validates exactly like number (no browser-style value correction). */
export interface NumberRules {
  readonly required?: RuleConfig<boolean>;
  readonly min?: RuleConfig<number>;
  readonly max?: RuleConfig<number>;
  /** Checked only when configured. Base: `min ?? 0`, compared with a float-safe tolerance. */
  readonly step?: RuleConfig<number>;
  readonly pattern?: RuleConfig<string>;
  readonly type?: MessageRule;
}

export class NumberRequired extends ValidationStrategy<boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class NumberMin extends ValidationStrategy<number> {
  readonly errorType = "rangeUnderflow" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class NumberMax extends ValidationStrategy<number> {
  readonly errorType = "rangeOverflow" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

/** Valid when `(value - base) / step` is within 1e-9 of a whole number. The base is `min ?? 0`. */
export class NumberStep extends ValidationStrategy<number> {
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

/** Built in: the typed text must parse (`!badInput`). */
export class NumberType extends BuiltInValidationStrategy {
  readonly errorType = "badInput" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class NumberValidations extends ValidationsTemplate<NumberRules> {
  protected readonly strategies: StrategiesFor<NumberRules> = {
    required: NumberRequired,
    min: NumberMin,
    max: NumberMax,
    step: NumberStep,
    pattern: NumberPattern,
    type: NumberType,
  };

  /** Empty when `valueAsText === ""` and not `badInput`. */
  protected isEmpty(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}
