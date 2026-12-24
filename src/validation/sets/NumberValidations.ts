import { BuiltInValidationStrategy, ValidationStrategy, type StrategiesFor } from "../ValidationStrategy.js";
import { ValidationsTemplate } from "../ValidationsTemplate.js";
import { checkStep, isAligned } from "../step.js";
import type { MessageRule, RuleConfig, ValidationContext } from "../types.js";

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
  isValid(value: number, { badInput }: ValidationContext): boolean {
    return !this.parameter || badInput === true || !Number.isNaN(value);
  }
}

export class NumberMin extends ValidationStrategy<number, number> {
  readonly errorType = "rangeUnderflow" as const;
  isValid(value: number): boolean {
    return value >= this.parameter;
  }
}

export class NumberMax extends ValidationStrategy<number, number> {
  readonly errorType = "rangeOverflow" as const;
  isValid(value: number): boolean {
    return value <= this.parameter;
  }
}

/** Valid when `(value - base) / step` is within 1e-9 of a whole number. The base is `min ?? 0`. */
export class NumberStep extends ValidationStrategy<number, number, NumberRules> {
  readonly errorType = "stepMismatch" as const;

  constructor(config: RuleConfig<number>) {
    super(config);
    checkStep(config.parameter);
  }

  isValid(value: number, _context: ValidationContext, { min }: NumberRules): boolean {
    return isAligned(value - (min?.parameter ?? 0), this.parameter);
  }
}

/** Built in: the typed text must parse (`!badInput`). */
export class NumberType extends BuiltInValidationStrategy<number> {
  readonly errorType = "badInput" as const;
  isValid(_value: number, { badInput }: ValidationContext): boolean {
    return badInput !== true;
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
  protected isEmpty(value: number, { badInput }: ValidationContext): boolean {
    return Number.isNaN(value) && badInput !== true;
  }
}
