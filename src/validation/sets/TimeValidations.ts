import { BuiltInValidationStrategy, ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { MessageRule, RuleConfig } from "../types";
import type { ValidatorInput } from "../ValidatorInput";

/**
 * Rules as written in a field config for date, time, datetime-local, month and week.
 * Limits are strings in the input's own HTML format ("2024-01-31", "08:30", "2024-01-31T08:30",
 * "2024-01", "2024-W05"), and `step` is in the kind's unit (days, seconds, seconds, months, weeks).
 */
export interface TimeRulesConfig {
  readonly required?: RuleConfig<boolean>;
  readonly min?: RuleConfig<string>;
  readonly max?: RuleConfig<string>;
  readonly step?: RuleConfig<number>;
  readonly type?: MessageRule;
}

/**
 * A limit normalized by the time control into the same unit as `ValidatorInput.valueAsNumber`
 * (milliseconds, or months for `month`).
 */
export interface TimeLimit {
  readonly bound: number;
  /**
   * Set only for an overnight `time` range (min > max). It holds the opposite limit, and the
   * value is then valid when `value >= min || value <= max`.
   */
  readonly reversedWith?: number;
}

/** Rules after the time control has normalized them. One set serves every time kind. */
export interface TimeRules {
  readonly required?: RuleConfig<boolean>;
  readonly min?: RuleConfig<TimeLimit>;
  readonly max?: RuleConfig<TimeLimit>;
  /** In the same unit as `valueAsNumber`. Checked only when configured. */
  readonly step?: RuleConfig<number>;
  readonly type?: MessageRule;
}

export class TimeRequired extends ValidationStrategy<boolean> {
  readonly errorType = "valueMissing" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class TimeMin extends ValidationStrategy<TimeLimit> {
  readonly errorType = "rangeUnderflow" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class TimeMax extends ValidationStrategy<TimeLimit> {
  readonly errorType = "rangeOverflow" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

export class TimeStep extends ValidationStrategy<number> {
  readonly errorType = "stepMismatch" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

/** Built in: the typed text must parse (`!badInput`). */
export class TimeType extends BuiltInValidationStrategy {
  readonly errorType = "badInput" as const;
  isValid(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}

/** Compares `valueAsNumber` against normalized limits, so it does not depend on which time kind it validates. */
export class TimeValidations extends ValidationsTemplate<TimeRules> {
  protected readonly strategies: StrategiesFor<TimeRules> = {
    required: TimeRequired,
    min: TimeMin,
    max: TimeMax,
    step: TimeStep,
    type: TimeType,
  };

  /** Empty when `valueAsText === ""` and not `badInput`. */
  protected isEmpty(_input: ValidatorInput): boolean {
    throw new Error("Not implemented");
  }
}
