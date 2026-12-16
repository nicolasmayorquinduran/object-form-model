import { FormControl } from "../FormControl";
import type { TimeKind } from "../../element/types";
import type { ValidatorInput } from "../../validation/ValidatorInput";
import type { HeldFor, RulesFor, ValidationRulesFor } from "../../kind/types";

/**
 * Control for date, time, datetime-local, month and week. One parser per kind turns both the value and the
 * `min`/`max` limits into the same unit (milliseconds, or months for `month`), and scales `step` into that
 * unit. Overnight `time` ranges (min > max) become limits with `reversedWith`.
 */
export class TimeControl<K extends TimeKind> extends FormControl<K> {
  protected toValidatorInput(_held: HeldFor<K>): ValidatorInput {
    throw new Error("Not implemented");
  }

  protected normalizeRules(_rules: RulesFor<K>): ValidationRulesFor<K> {
    throw new Error("Not implemented");
  }
}
