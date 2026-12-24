import { BuiltInValidationStrategy, ValidationStrategy, type StrategiesFor } from "../ValidationStrategy.js";
import { ValidationsTemplate } from "../ValidationsTemplate.js";
import { InvalidLimitError } from "../../errors.js";
import { ElementKind } from "../../element/types.js";
import { checkStep, isAligned } from "../step.js";
import { parseTime, type ParsedTime } from "../timeFormat.js";
import type { MessageRule, RuleConfig, ValidationContext } from "../types.js";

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

function parseLimit(limit: string): ParsedTime {
  const parsed = parseTime(limit);
  if (parsed === undefined) throw new InvalidLimitError(limit);
  return parsed;
}

/** Only for times: from 22:00 to 06:00 goes through midnight. */
function isInOvernightRange(value: number, { min, max }: TimeRules): boolean {
  if (min === undefined || max === undefined) return false;
  const [from, to] = [parseLimit(min.parameter), parseLimit(max.parameter)];
  const isOvernight = from.kind === ElementKind.Time && to.kind === ElementKind.Time && from.amount > to.amount;
  return isOvernight && (value >= from.amount || value <= to.amount);
}

/** The value as a number. `NaN`, which passes no limit, when it isn't a real date or time. */
function amountOf(value: string): number {
  return parseTime(value)?.amount ?? NaN;
}

/** `badInput` counts as a value: the user did type something. */
export class TimeRequired extends ValidationStrategy<boolean, string> {
  readonly errorType = "valueMissing" as const;
  isValid(value: string, { badInput }: ValidationContext): boolean {
    return !this.parameter || badInput === true || value !== "";
  }
}

/**
 * Not before `min`. In an overnight range (`min > max`), a value up to `max` is valid too. A value
 * outside the range fails both `min` and `max`, as in the browser.
 */
export class TimeMin extends ValidationStrategy<string, string, TimeRules> {
  readonly errorType = "rangeUnderflow" as const;
  private readonly limit = parseLimit(this.parameter);

  isValid(value: string, _context: ValidationContext, rules: TimeRules): boolean {
    const amount = amountOf(value);
    return amount >= this.limit.amount || isInOvernightRange(amount, rules);
  }
}

/** Not after `max`. In an overnight range (`min > max`), a value from `min` on is valid too. */
export class TimeMax extends ValidationStrategy<string, string, TimeRules> {
  readonly errorType = "rangeOverflow" as const;
  private readonly limit = parseLimit(this.parameter);

  isValid(value: string, _context: ValidationContext, rules: TimeRules): boolean {
    const amount = amountOf(value);
    return amount <= this.limit.amount || isInOvernightRange(amount, rules);
  }
}

/** Aligned to the step, counting from `min`. */
export class TimeStep extends ValidationStrategy<number, string, TimeRules> {
  readonly errorType = "stepMismatch" as const;

  constructor(config: RuleConfig<number>) {
    super(config);
    checkStep(config.parameter);
  }

  isValid(value: string, _context: ValidationContext, { min }: TimeRules): boolean {
    const base = min === undefined ? 0 : parseLimit(min.parameter).amount;
    return isAligned(amountOf(value) - base, this.parameter);
  }
}

/** Built in: the typed text must parse (`!badInput`). */
export class TimeType extends BuiltInValidationStrategy<string> {
  readonly errorType = "badInput" as const;
  isValid(_value: string, { badInput }: ValidationContext): boolean {
    return badInput !== true;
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
  protected isEmpty(value: string, { badInput }: ValidationContext): boolean {
    return value === "" && badInput !== true;
  }
}
