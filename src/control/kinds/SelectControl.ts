import { FormControl } from "../FormControl.js";
import type { SelectSnapshot } from "../../element/snapshots.js";
import type { ElementKind } from "../../element/types.js";
import type { ControlValueFor, ElementStateFor } from "../../kind/types.js";
import type { ValidationContext } from "../../validation/types.js";
import { SingleOptionValidations } from "../../validation/sets/SingleOptionValidations.js";
import { MultipleOptionValidations, type MultipleOptionValue } from "../../validation/sets/MultipleOptionValidations.js";

/**
 * Control for single and multiple `<select>`. Its `controlValue` is the selected option's value (`select`) or the selected
 * values (`select:multiple`).
 * A value that no option has is kept in the state until an element is read.
 * A selected placeholder with `value=""` counts as nothing selected.
 */
export class SelectControl extends FormControl<ElementKind.Select> {
  get controlValue(): ControlValueFor<ElementKind.Select> {
    return this.state.missingValue ?? this.held.snapshot.options.find((o) => o.selected)?.value ?? "";
  }

  setControlValue(value: ControlValueFor<ElementKind.Select>): this {
    const options = this.held.snapshot.options.map((o) => ({ ...o, selected: o.value === value }));
    const isMissing = value !== "" && !options.some((o) => o.selected);
    return this.withHeld(this.held.with({ options }), isMissing ? value : undefined);
  }

  get validators() {
    return new SingleOptionValidations(this.rules);
  }

  protected get elementState(): ElementStateFor<ElementKind.Select> {
    const { options, disabled } = this.held.snapshot;
    return { value: this.controlValue, options, disabled };
  }

  protected get attributeNames() {
    return ["required"] as const;
  }

  protected override get elementAttributes() {
    return {};
  }

  protected override mismatchOf({ multiple }: SelectSnapshot): string | undefined {
    return multiple ? "the `multiple` attribute" : undefined;
  }

  protected get context(): ValidationContext {
    return {
      disabled: this.held.snapshot.disabled,
      available: this.held.snapshot.options.map((o) => o.value),
    };
  }
}

/** See `SelectControl`. */
export class SelectMultipleControl extends FormControl<ElementKind.SelectMultiple> {
  get controlValue(): ControlValueFor<ElementKind.SelectMultiple> {
    return this.state.missingValue ?? this.held.snapshot.options.filter((o) => o.selected).map((o) => o.value);
  }

  setControlValue(value: ControlValueFor<ElementKind.SelectMultiple>): this {
    const options = this.held.snapshot.options.map((o) => ({ ...o, selected: value.includes(o.value) }));
    const isMissing = value.some((v) => !options.some((o) => o.value === v));
    return this.withHeld(this.held.with({ options }), isMissing ? Object.freeze([...value]) : undefined);
  }

  /** The order doesn't matter: the element decides it. */
  protected override isSameValue(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((value) => b.includes(value));
  }

  get validators() {
    return new MultipleOptionValidations(this.rules);
  }

  /** Each selected option, keyed by its value. */
  protected override get validatedValue(): MultipleOptionValue {
    return new Map(this.controlValue.map((value) => [value, value]));
  }

  protected get elementState(): ElementStateFor<ElementKind.SelectMultiple> {
    const { options, disabled } = this.held.snapshot;
    return { options, disabled };
  }

  protected get attributeNames() {
    return ["required"] as const;
  }

  protected override get elementAttributes() {
    return { multiple: true };
  }

  protected override mismatchOf({ multiple }: SelectSnapshot): string | undefined {
    return multiple ? undefined : "no `multiple` attribute";
  }

  protected get context(): ValidationContext {
    return {
      disabled: this.held.snapshot.disabled,
      available: this.held.snapshot.options.map((o) => o.value),
    };
  }
}
