import { FormControl } from "../FormControl";
import type { NumberKind } from "../../element/types";
import type { ControlValueFor, ElementStateFor, HeldFor, RulesFor, ValidatedValueFor } from "../../kind/types";
import type { ValidationContext } from "../../validation/types";
import type { ValidationsTemplate } from "../../validation/ValidationsTemplate";
import { NumberValidations } from "../../validation/sets/NumberValidations";

/**
 * Control for number and range. Its `controlValue` is the snapshot's `value` parsed as a number (`NaN` when
 * empty or unparseable).
 */
export class NumberControl<K extends NumberKind> extends FormControl<K> {
  get controlValue(): ControlValueFor<K> {
    const text = this.held.snapshot.value;
    return text === "" ? NaN : Number(text);
  }

  setControlValue(value: ControlValueFor<K>): this {
    return this.withHeld(this.held.with({ value: Number.isNaN(value) ? "" : String(value), badInput: false }) as HeldFor<K>);
  }

  // The cast is needed because `K` is generic here: TypeScript can't look it up in `KindConfigMap`.
  get validators(): ValidationsTemplate<RulesFor<K>, ValidatedValueFor<K>> {
    return new NumberValidations(this.rules) as unknown as ValidationsTemplate<RulesFor<K>, ValidatedValueFor<K>>;
  }

  protected get elementState(): ElementStateFor<K> {
    const { value, badInput, disabled } = this.held.snapshot;
    return { value, badInput, disabled } as ElementStateFor<K>;
  }

  protected get context(): ValidationContext {
    return { disabled: this.held.snapshot.disabled, badInput: this.held.snapshot.badInput };
  }
}
