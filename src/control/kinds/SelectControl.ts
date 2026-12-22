import { FormControl } from "../FormControl";
import type { ElementKind } from "../../element/types";
import type { ControlValueFor } from "../../kind/types";
import type { ValidationContext } from "../../validation/types";
import { SingleOptionValidations } from "../../validation/sets/SingleOptionValidations";
import { MultipleOptionValidations, type MultipleOptionValue } from "../../validation/sets/MultipleOptionValidations";

/**
 * Control for single and multiple `<select>`. Its value is the selected option's value (`select`) or the selected
 * values (`select:multiple`).
 * A selected placeholder with `value=""` counts as nothing selected.
 */
export class SelectControl extends FormControl<ElementKind.Select> {
  get value(): ControlValueFor<ElementKind.Select> {
    return this.held.snapshot.options.filter((o) => o.selected).map((o) => o.value)[0] ?? "";
  }

  setValue(value: ControlValueFor<ElementKind.Select>): this {
    return this.withHeld(this.held.with({ options: this.held.snapshot.options.map((o) => ({ ...o, selected: o.value === value })) }));
  }

  get validators() {
    return new SingleOptionValidations(this.rules);
  }

  protected get context(): ValidationContext {
    return {
      disabled: this.held.snapshot.disabled,
      available: this.held.snapshot.options.filter((o) => !o.disabled).map((o) => o.value),
    };
  }
}

/** See `SelectControl`. */
export class SelectMultipleControl extends FormControl<ElementKind.SelectMultiple> {
  get value(): ControlValueFor<ElementKind.SelectMultiple> {
    return this.held.snapshot.options.filter((o) => o.selected).map((o) => o.value);
  }

  setValue(value: ControlValueFor<ElementKind.SelectMultiple>): this {
    return this.withHeld(this.held.with({ options: this.held.snapshot.options.map((o) => ({ ...o, selected: value.includes(o.value) })) }));
  }

  get validators() {
    return new MultipleOptionValidations(this.rules);
  }

  /** Each selected option, keyed by its value. */
  protected override get validatedValue(): MultipleOptionValue {
    return new Map(this.value.map((value) => [value, value]));
  }

  protected get context(): ValidationContext {
    return {
      disabled: this.held.snapshot.disabled,
      available: this.held.snapshot.options.filter((o) => !o.disabled).map((o) => o.value),
    };
  }
}
