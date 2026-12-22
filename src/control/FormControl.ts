import type { ElementKind } from "../element/types";
import { ValidationResultEnum, type ErrorState, type ValidationContext, type ValidationsState } from "../validation/types";
import { combineResults, type ValidationsTemplate } from "../validation/ValidationsTemplate";
import type {
  AdapterFor,
  ControlValueFor,
  HeldFor,
  RuleKeyFor,
  RulesFor,
  ValidatedValueFor,
} from "../kind/types";
import type { ControlAttributes, ControlInit, ControlState, CustomRule } from "./types";

/**
 * Immutable state of one field. It knows nothing about the DOM or about `Payload`.
 *
 * - **State changes** return a new control, or `this` when nothing changes, so frameworks can
 *   detect changes by reference.
 * - **Commands** act through the adapter's handle and never change state.
 *
 * All state derives from the held adapter snapshot(s). The framework guarantees that the held
 * adapters match the mounted elements by calling `update` and `removeElement`.
 * Before any element is given, the control holds an adapter with an empty snapshot and no handle.
 */
export abstract class FormControl<Kind extends ElementKind> {
  /** Created from its element(s) and its rules. `state` is only given when a control copies itself. */
  constructor(
    protected readonly held: HeldFor<Kind>,
    protected readonly rules: RulesFor<Kind>,
    protected readonly init: ControlInit<Kind>,
    protected readonly state: Partial<ControlState<Kind>> = {},
  ) {}

  // ---- Defined per kind by subclasses

  /** The current value: what `setValue` accepts, and what `toPayload` and custom rules receive. */
  abstract get value(): ControlValueFor<Kind>;

  /** New current value. Never changes `initialValue`. */
  abstract setValue(value: ControlValueFor<Kind>): this;

  /** The kind's validation set: created with this control's rules, it validates `validatedValue`. */
  abstract get validators(): ValidationsTemplate<RulesFor<Kind>, ValidatedValueFor<Kind>>;

  /** `value` as the validation set takes it. The same value, except for a multiple select. */
  protected get validatedValue(): ValidatedValueFor<Kind> {
    return this.value as ValidatedValueFor<Kind>;
  }

  /** What the validators need from the element besides the value. */
  protected abstract get context(): ValidationContext;

  /** A copy that holds `held`, or `this` when the value would stay the same. */
  protected withHeld(held: HeldFor<Kind>): this {
    // `{ ...this }` would lose every getter and method, so the copy is created by its own class.
    const Control = this.constructor as new (
      held: HeldFor<Kind>,
      rules: RulesFor<Kind>,
      init: ControlInit<Kind>,
      state: Partial<ControlState<Kind>>,
    ) => this;
    const next = new Control(held, this.rules, this.init, { ...this.state, initialValue: this.initialValue });
    return sameValue(next.value, this.value) ? this : next;
  }

  // ---- Derived state

  get name(): string {
    return this.init.name;
  }

  get kind(): Kind {
    return this.init.kind;
  }

  get initialValue(): ControlValueFor<Kind> {
    return this.state.initialValue ?? this.value;
  }

  /** Rules and custom rules combined: `Invalid > Valid > NotApplicable`. */
  get validationState(): ValidationsState<RuleKeyFor<Kind>> {
    const rules = this.validators.validate(this.validatedValue, this.context);
    const customErrors: Record<string, ErrorState> = {};
    for (const rule of this.init.customRules) {
      const result = this.context.disabled
        ? ValidationResultEnum.NotApplicable
        : rule.validate(this.value);
      customErrors[rule.name] = { type: "customError", result, message: rule.message };
    }
    const results = [rules.result, ...Object.values(customErrors).map((e) => e.result)];
    return { result: combineResults(results), errorsState: rules.errorsState, customErrors };
  }

  /** Shallow comparison of `value` against `initialValue`. */
  get hasChanged(): boolean {
    return !sameValue(this.value, this.initialValue);
  }

  get isTouched(): boolean {
    throw new Error("Not implemented");
  }

  get isFocused(): boolean {
    throw new Error("Not implemented");
  }

  /** From the snapshot. A group is disabled when all of its options are. */
  get isDisabled(): boolean {
    return this.context.disabled;
  }

  get attributes(): ControlAttributes {
    throw new Error("Not implemented");
  }

  // ---- State changes

  /**
   * Takes a new snapshot of an element. The first one sets `initialValue` unless `patchValue`
   * or `setInitialValue` already did. Groups match the adapter to an option by `value`, and append unknown values.
   * Throws when the snapshot's `type`/`multiple` does not match the declared kind.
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

  /** New current value and `initialValue`, so the field has not changed any more. */
  patchValue(_value: ControlValueFor<Kind>): this {
    throw new Error("Not implemented");
  }

  /** New `initialValue`. Never changes the current value. */
  setInitialValue(_value: ControlValueFor<Kind>): this {
    throw new Error("Not implemented");
  }

  /** Restores `initialValue` (or the empty value) and clears `isTouched`. Keeps `isFocused` and the rules. */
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

  /** Adds the given rules, or replaces the ones with the same name. `undefined` removes a rule. The rest stay. */
  setRules(_rules: RulesFor<Kind>): this {
    throw new Error("Not implemented");
  }

  /** Adds a custom rule, or replaces the one with the same name. */
  setCustomRule(_rule: CustomRule<Kind>): this {
    throw new Error("Not implemented");
  }

  // ---- Commands

  /**
   * Groups focus the checked option, or else the first enabled one. Without a handle it does
   * nothing and returns `false`.
   */
  focusElement(_options?: FocusOptions): boolean {
    throw new Error("Not implemented");
  }
}

/** Shallow comparison, so two lists with the same items are the same value. */
function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
  }
  return Object.is(a, b);
}
