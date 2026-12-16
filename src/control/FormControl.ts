import type { ElementKind } from "../element/types";
import type { ValidationsState } from "../validation/types";
import type { ValidatorInput } from "../validation/ValidatorInput";
import type { ValidationsTemplate } from "../validation/ValidationsTemplate";
import type { AdapterFor, ControlValueFor, HeldFor, RuleKeyFor, RulesFor, ValidationRulesFor } from "../kind/types";
import type { ControlAttributes, ControlInit, ControlState } from "./types";

/**
 * Immutable state of one field. It knows nothing about the DOM or about `Payload`.
 *
 * - **State changes** return a new control, or `this` when nothing changes, so frameworks can
 *   detect changes by reference.
 * - **Commands** return `void` and act through the adapter's handle.
 *
 * All state derives from the held adapter snapshot(s). The framework guarantees that the held
 * adapters match the mounted elements by calling `update` and `removeElement`.
 * Before any element is given, the control holds an adapter with an empty snapshot and no handle.
 */
export abstract class FormControl<Kind extends ElementKind> {
  constructor(
    protected readonly init: ControlInit<Kind>,
    protected readonly state?: ControlState<Kind>,
  ) {}

  // ---- Defined per kind by subclasses

  /** Builds the normalized input from what the control holds. */
  protected abstract toValidatorInput(held: HeldFor<Kind>): ValidatorInput;

  /** Converts config rules into what the validation set expects (identity except for time kinds). */
  protected abstract normalizeRules(rules: RulesFor<Kind>): ValidationRulesFor<Kind>;

  /** A copy with `changes` applied, or `this` when nothing would change. */
  protected with(_changes: Partial<ControlState<Kind>>): this {
    throw new Error("Not implemented");
  }

  protected get validations(): ValidationsTemplate<ValidationRulesFor<Kind>> {
    throw new Error("Not implemented");
  }

  // ---- Derived state

  get name(): string {
    throw new Error("Not implemented");
  }

  get kind(): Kind {
    throw new Error("Not implemented");
  }

  get input(): ValidatorInput {
    throw new Error("Not implemented");
  }

  /** Rules and custom validators combined: `Invalid > Valid > NotApplicable > Undefined`. */
  get validationState(): ValidationsState<RuleKeyFor<Kind>> {
    throw new Error("Not implemented");
  }

  /** The current value, in the same shape that `setValue` accepts. */
  get value(): ControlValueFor<Kind> {
    throw new Error("Not implemented");
  }

  get initialValue(): ControlValueFor<Kind> | undefined {
    throw new Error("Not implemented");
  }

  /** Shallow comparison of `value` against `initialValue`. */
  get hasChanged(): boolean {
    throw new Error("Not implemented");
  }

  get isTouched(): boolean {
    throw new Error("Not implemented");
  }

  get isFocused(): boolean {
    throw new Error("Not implemented");
  }

  /** From the snapshot. A group is disabled when all of its options are. */
  get isDisabled(): boolean {
    throw new Error("Not implemented");
  }

  get attributes(): ControlAttributes {
    throw new Error("Not implemented");
  }

  // ---- State changes

  /**
   * Takes a new snapshot of an element. The first one sets `initialValue` unless `patchValue`
   * already did. Groups match the adapter to an option by `value`, and append unknown values.
   * Throws when the snapshot's `type`/`multiple` does not match the declared kind, or when it
   * arrives disabled and the field cannot be disabled.
   */
  update(_adapter: AdapterFor<Kind>): this {
    throw new Error("Not implemented");
  }

  /**
   * The element was unmounted. Groups drop the matching option. Other kinds keep their value
   * and drop the handle.
   */
  removeElement(_adapter?: AdapterFor<Kind>): this {
    throw new Error("Not implemented");
  }

  /** New current value. Never changes `initialValue`. */
  setValue(_value: ControlValueFor<Kind>): this {
    throw new Error("Not implemented");
  }

  /** New `initialValue`. Also updates the current value when the field has not changed. */
  patchValue(_value: ControlValueFor<Kind>): this {
    throw new Error("Not implemented");
  }

  /** Restores `initialValue` (or the empty value) and clears `isTouched`. Keeps `isFocused`. */
  reset(): this {
    throw new Error("Not implemented");
  }

  markFocused(): this {
    throw new Error("Not implemented");
  }

  /** Not focused, and touched. */
  markBlurred(): this {
    throw new Error("Not implemented");
  }

  markTouched(): this {
    throw new Error("Not implemented");
  }

  /** New values for the fields that the validators depend on. Same instance when they are shallow-equal. */
  withDependencies(_values: Readonly<Record<string, unknown>>): this {
    throw new Error("Not implemented");
  }

  // ---- Commands

  /** Groups focus the checked option, or else the first enabled one. Does nothing without a handle. */
  focusElement(_options?: FocusOptions): void {
    throw new Error("Not implemented");
  }
}
