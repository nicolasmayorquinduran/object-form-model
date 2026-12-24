import { FormControl } from "../FormControl";
import type { ElementKind } from "../../element/types";
import type { AdapterFor, ControlValueFor, ElementStateFor } from "../../kind/types";
import type { ValidationContext } from "../../validation/types";
import { SingleOptionValidations } from "../../validation/sets/SingleOptionValidations";

/**
 * Control for a radio group: several `<input type="radio">` that share a `name`. Holds one adapter per option,
 * matched by its `value`, and the framework adds and removes options through `update` and
 * `removeElement`. Its `controlValue` is the checked option's value.
 * Only one option can be checked: when an adapter arrives checked, every other option becomes unchecked.
 * The group is disabled when every option is.
 */
export class RadioGroupControl extends FormControl<ElementKind.RadioGroup> {
  get controlValue(): ControlValueFor<ElementKind.RadioGroup> {
    return this.held.filter((o) => o.snapshot.checked).map((o) => o.snapshot.value)[0] ?? "";
  }

  setControlValue(value: ControlValueFor<ElementKind.RadioGroup>): this {
    return this.withHeld(this.held.map((o) => o.with({ checked: o.snapshot.value === value })));
  }

  get validators() {
    return new SingleOptionValidations(this.rules);
  }

  /** The same shape as a select: one option per radio, `selected` when it is checked. */
  protected get elementState(): ElementStateFor<ElementKind.RadioGroup> {
    return {
      value: this.controlValue,
      options: this.held.map(({ snapshot: { value, checked, disabled } }) => ({ value, selected: checked, disabled })),
      disabled: this.isDisabled,
    };
  }

  protected get context(): ValidationContext {
    return {
      disabled: this.held.length > 0 && this.held.every((o) => o.snapshot.disabled),
      available: this.held.map((o) => o.snapshot.value),
    };
  }

  override update(_adapter: AdapterFor<ElementKind.RadioGroup>): this {
    throw new Error("Not implemented");
  }
}
