import { FormControl } from "../FormControl";
import type { TimeKind } from "../../element/types";
import type { ControlValueFor, HeldFor, RulesFor, ValidatedValueFor } from "../../kind/types";
import type { ValidationContext } from "../../validation/types";
import type { ValidationsTemplate } from "../../validation/ValidationsTemplate";
import { TimeValidations } from "../../validation/sets/TimeValidations";

/**
 * Control for date, time, datetime-local, month and week. Its value is the snapshot's `value` string, in the
 * input's own format.
 */
export class TimeControl<K extends TimeKind> extends FormControl<K> {
  get value(): ControlValueFor<K> {
    return this.held.snapshot.value;
  }

  setValue(value: ControlValueFor<K>): this {
    return this.withHeld(this.held.with({ value }) as HeldFor<K>);
  }

  // The cast is needed because `K` is generic here: TypeScript can't look it up in `KindConfigMap`.
  get validators(): ValidationsTemplate<RulesFor<K>, ValidatedValueFor<K>> {
    return new TimeValidations(this.rules) as unknown as ValidationsTemplate<RulesFor<K>, ValidatedValueFor<K>>;
  }

  protected get context(): ValidationContext {
    return { disabled: this.held.snapshot.disabled, badInput: this.held.snapshot.badInput };
  }
}
