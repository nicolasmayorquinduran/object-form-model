import { FormControl } from "../FormControl";
import type { InputAdapter } from "../../element/adapter";
import type { ElementKind, GroupKind } from "../../element/types";
import type { AdapterFor, ControlValueFor } from "../../kind/types";
import type { ValidationContext } from "../../validation/types";
import { SingleOptionValidations } from "../../validation/sets/SingleOptionValidations";
import { MultipleOptionValidations } from "../../validation/sets/MultipleOptionValidations";

/**
 * A field made of several `<input>` elements that share a `name`. Holds one adapter per option,
 * matched by its `value`, and the framework adds and removes options through `update` and
 * `removeElement`. Its value is the checked option's value (radio) or the checked values (checkbox).
 * The group is disabled when every option is.
 */
export abstract class GroupControl<K extends GroupKind> extends FormControl<K> {
  protected get context(): ValidationContext {
    const options: readonly InputAdapter[] = this.held;
    return {
      disabled: options.length > 0 && options.every((o) => o.snapshot.disabled),
      available: options.filter((o) => !o.snapshot.disabled).map((o) => o.snapshot.value),
    };
  }
}

/** Only one option can be checked: when an adapter arrives checked, every other option becomes unchecked. */
export class RadioGroupControl extends GroupControl<ElementKind.RadioGroup> {
  get value(): ControlValueFor<ElementKind.RadioGroup> {
    return this.held.filter((o) => o.snapshot.checked).map((o) => o.snapshot.value)[0] ?? "";
  }

  setValue(value: ControlValueFor<ElementKind.RadioGroup>): this {
    return this.withHeld(this.held.map((o) => o.with({ checked: o.snapshot.value === value })));
  }

  get validators() {
    return new SingleOptionValidations(this.rules);
  }

  override update(_adapter: AdapterFor<ElementKind.RadioGroup>): this {
    throw new Error("Not implemented");
  }
}

/** Each checkbox reports its own changes, so no option is changed implicitly. */
export class CheckboxGroupControl extends GroupControl<ElementKind.CheckboxGroup> {
  get value(): ControlValueFor<ElementKind.CheckboxGroup> {
    return this.held.filter((o) => o.snapshot.checked).map((o) => o.snapshot.value);
  }

  setValue(value: ControlValueFor<ElementKind.CheckboxGroup>): this {
    return this.withHeld(this.held.map((o) => o.with({ checked: value.includes(o.snapshot.value) })));
  }

  get validators() {
    return new MultipleOptionValidations(this.rules);
  }
}
