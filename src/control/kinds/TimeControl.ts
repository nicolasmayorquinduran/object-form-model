import { FormControl } from "../FormControl.js";
import type { TimeKind } from "../../element/types.js";
import type { ControlValueFor, ElementStateFor, HeldFor, RulesFor, ValidatedValueFor } from "../../kind/types.js";
import type { ValidationContext } from "../../validation/types.js";
import type { ValidationsTemplate } from "../../validation/ValidationsTemplate.js";
import { InvalidLimitError } from "../../errors.js";
import { parseTime } from "../../validation/timeFormat.js";
import { TimeValidations, type TimeRules } from "../../validation/sets/TimeValidations.js";

/**
 * Control for date, time, datetime-local, month and week. Its `controlValue` is the snapshot's `value` string, in the
 * input's own format.
 */
export class TimeControl<K extends TimeKind> extends FormControl<K> {
  get controlValue(): ControlValueFor<K> {
    return this.held.snapshot.value;
  }

  setControlValue(value: ControlValueFor<K>): this {
    return this.withHeld(this.held.with({ value, badInput: false }) as HeldFor<K>);
  }

  // The cast is needed because `K` is generic here: TypeScript can't look it up in `KindConfigMap`.
  get validators(): ValidationsTemplate<RulesFor<K>, ValidatedValueFor<K>> {
    this.checkLimits();
    return new TimeValidations(this.rules) as unknown as ValidationsTemplate<RulesFor<K>, ValidatedValueFor<K>>;
  }

  /** Throws `InvalidLimitError` for a limit that is right, but for another kind: "08:30" in a date field. */
  private checkLimits(): void {
    const { min, max }: TimeRules = this.rules;
    for (const rule of [min, max]) {
      const parsed = rule && parseTime(rule.parameter);
      if (rule && parsed && parsed.kind !== this.kind) throw new InvalidLimitError(rule.parameter, this.kind);
    }
  }

  protected get elementState(): ElementStateFor<K> {
    const { value, badInput, disabled } = this.held.snapshot;
    return { value, badInput, disabled } as ElementStateFor<K>;
  }

  protected get attributeNames() {
    return ["required", "min", "max", "step"] as const;
  }

  protected override get isUnreadable(): boolean {
    return this.held.snapshot.badInput;
  }

  protected get context(): ValidationContext {
    return { disabled: this.held.snapshot.disabled, badInput: this.held.snapshot.badInput };
  }
}
