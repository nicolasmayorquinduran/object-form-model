import { BuiltInValidationStrategy, ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { MessageRule, RuleConfig, ValidationContext } from "../types";

/** Rules for number and range. Range validates exactly like number (no browser-style value correction). */
export interface NumberRules {
  readonly required?: RuleConfig<boolean>;
  readonly min?: RuleConfig<number>;
  readonly max?: RuleConfig<number>;
  /** Checked only when configured. Base: `min ?? 0`, compared with a float-safe tolerance. */
  readonly step?: RuleConfig<number>;
  readonly type?: MessageRule;
}

/** `badInput` counts as a value: the user did type something. */
export class NumberRequired extends ValidationStrategy<boolean, number> {
  readonly errorType = "valueMissing" as const;
  isValid(_value: number): boolean {
    throw new Error("Not implemented");
  }
}

export class NumberMin extends ValidationStrategy<number, number> {
  readonly errorType = "rangeUnderflow" as const;
  isValid(_value: number): boolean {
    throw new Error("Not implemented");
  }
}

export class NumberMax extends ValidationStrategy<number, number> {
  readonly errorType = "rangeOverflow" as const;
  isValid(_value: number): boolean {
    throw new Error("Not implemented");
  }
}

/** Valid when `(value - base) / step` is within 1e-9 of a whole number. The base is `min ?? 0`. */
export class NumberStep extends ValidationStrategy<number, number, NumberRules> {
  readonly errorType = "stepMismatch" as const;
  isValid(_value: number, _context: ValidationContext, _rules: NumberRules): boolean {
    throw new Error("Not implemented");
  }
}

/** Built in: the typed text must parse (`!badInput`). */
export class NumberType extends BuiltInValidationStrategy<number> {
  readonly errorType = "badInput" as const;
  isValid(_value: number): boolean {
    throw new Error("Not implemented");
  }
}

export class NumberValidations extends ValidationsTemplate<NumberRules, number> {
  protected readonly strategies: StrategiesFor<NumberRules, number> = {
    required: NumberRequired,
    min: NumberMin,
    max: NumberMax,
    step: NumberStep,
    type: NumberType,
  };

  /** Empty when the value is `NaN` and the context has no `badInput`. */
  protected isEmpty(_value: number): boolean {
    throw new Error("Not implemented");
  }
}
