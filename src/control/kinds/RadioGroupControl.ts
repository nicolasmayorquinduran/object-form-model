import { FormControl } from "../FormControl.js";
import { deepEqual } from "../../equality.js";
import type { ElementKind } from "../../element/types.js";
import type { AdapterFor, ControlValueFor, ElementStateFor } from "../../kind/types.js";
import type { ValidationContext } from "../../validation/types.js";
import { SingleOptionValidations } from "../../validation/sets/SingleOptionValidations.js";

/**
 * Control for a radio group: several `<input type="radio">` that share a `name`. Holds one adapter per option,
 * matched by its `value`, and the framework adds and removes options through `update` and
 * `removeElement`. Its `controlValue` is the checked option's value.
 * Only one option can be checked: when an adapter arrives checked, every other option becomes unchecked.
 * The group is disabled when every option is.
 */
export class RadioGroupControl extends FormControl<ElementKind.RadioGroup> {
  get controlValue(): ControlValueFor<ElementKind.RadioGroup> {
    return this.state.missingValue ?? this.held.find((o) => o.snapshot.checked)?.snapshot.value ?? "";
  }

  setControlValue(value: ControlValueFor<ElementKind.RadioGroup>): this {
    const isMissing = value !== "" && !this.held.some((o) => o.snapshot.value === value);
    return this.withHeld(this.held.map((o) => o.with({ checked: o.snapshot.value === value })), isMissing ? value : undefined);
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

  protected get attributeNames() {
    return ["required"] as const;
  }

  protected get context(): ValidationContext {
    return {
      disabled: this.held.length > 0 && this.held.every((o) => o.snapshot.disabled),
      available: this.held.map((o) => o.snapshot.value),
    };
  }

  /** More options can still arrive, and one of them already checked: only a value that was set is decided. */
  protected override get isInitialValueSet(): boolean {
    return this.state.initialControlValue !== undefined;
  }

  override update(adapter: AdapterFor<ElementKind.RadioGroup>): this {
    this.checkKind(adapter);
    const { value, checked } = adapter.snapshot;
    const current = this.held.find((o) => o.snapshot.value === value);
    // A value that waits for its option leaves when that option is read, or when another one is checked.
    const keepsMissingValue = !checked && this.state.missingValue !== value;
    const missingValue = keepsMissingValue ? this.state.missingValue : undefined;
    const isSame = current?.hasElement === true && deepEqual(current.snapshot, adapter.snapshot);
    if (isSame && missingValue === this.state.missingValue) return this;

    const others = checked ? this.held.map((o) => (o.snapshot.checked ? o.with({ checked: false }) : o)) : this.held;
    const held = current ? others.map((o) => (o.snapshot.value === value ? adapter : o)) : [...others, adapter];
    // Reading a new option is part of loading, so it doesn't settle the initial value.
    const initial = current ? { initialControlValue: this.initialControlValue } : {};
    return this.copy({ held, state: { ...initial, missingValue } });
  }

  /**
   * Removes the option with the element's `value`, or the whole group without an element. The value goes away with
   * its option, but not when no option is left: the group is only hidden, and the value waits for it.
   */
  override removeElement(adapter?: AdapterFor<ElementKind.RadioGroup>): this {
    const held = adapter ? this.held.filter((o) => o.snapshot.value !== adapter.snapshot.value) : [];
    if (held.length === this.held.length) return this;
    const isHidden = held.length === 0 && this.controlValue !== "";
    const missingValue = isHidden ? this.controlValue : this.state.missingValue;
    return this.copy({ held, state: { initialControlValue: this.initialControlValue, missingValue } });
  }

  override focusElement(options?: FocusOptions): boolean {
    const enabled = this.held.filter((o) => !o.snapshot.disabled);
    const target = enabled.find((o) => o.snapshot.checked) ?? enabled[0];
    return target?.focus(options) ?? false;
  }
}
