import { BuiltInValidationStrategy, ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { MessageRule, RuleConfig, ValidationContext } from "../types";

/**
 * Rules as written in a field config for date, time, datetime-local, month and week.
 * Limits are strings in the input's own HTML format ("2024-01-31", "08:30", "2024-01-31T08:30",
 * "2024-01", "2024-W05"), and `step` is in the kind's unit (days, seconds, seconds, months, weeks).
 */
export interface TimeRules {
  readonly required?: RuleConfig<boolean>;
  readonly min?: RuleConfig<string>;
  readonly max?: RuleConfig<string>;
  readonly step?: RuleConfig<number>;
  readonly type?: MessageRule;
}

/** `badInput` counts as a value: the user did type something. */
export class TimeRequired extends ValidationStrategy<boolean, string> {
  readonly errorType = "valueMissing" as const;
  isValid(_value: string): boolean {
    throw new Error("Not implemented");
  }
}

/**
 * Not before `min`. In an overnight range (`min > max`), a value up to `max` is valid too. A value
 * outside the range fails both `min` and `max`, as in the browser.
 */
export class TimeMin extends ValidationStrategy<string, string, TimeRules> {
  readonly errorType = "rangeUnderflow" as const;
  isValid(_value: string, _context: ValidationContext, _rules: TimeRules): boolean {
    throw new Error("Not implemented");
  }
}

/** Not after `max`. In an overnight range (`min > max`), a value from `min` on is valid too. */
export class TimeMax extends ValidationStrategy<string, string, TimeRules> {
  readonly errorType = "rangeOverflow" as const;
  isValid(_value: string, _context: ValidationContext, _rules: TimeRules): boolean {
    throw new Error("Not implemented");
  }
}

/** Aligned to the step, counting from `min`. */
export class TimeStep extends ValidationStrategy<number, string, TimeRules> {
  readonly errorType = "stepMismatch" as const;
  isValid(_value: string, _context: ValidationContext, _rules: TimeRules): boolean {
    throw new Error("Not implemented");
  }
}

/** Built in: the typed text must parse (`!badInput`). */
export class TimeType extends BuiltInValidationStrategy<string> {
  readonly errorType = "badInput" as const;
  isValid(_value: string): boolean {
    throw new Error("Not implemented");
  }
}

/**
 * Receives the value and the limits as strings in the input's own format.
 */
export class TimeValidations extends ValidationsTemplate<TimeRules, string> {
  protected readonly strategies: StrategiesFor<TimeRules, string> = {
    required: TimeRequired,
    min: TimeMin,
    max: TimeMax,
    step: TimeStep,
    type: TimeType,
  };

  /** Empty when the value is `""` and the context has no `badInput`. */
  protected isEmpty(_value: string): boolean {
    throw new Error("Not implemented");
  }
}
