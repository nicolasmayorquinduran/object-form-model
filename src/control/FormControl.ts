import type { ElementAdapter } from "../element/adapter.js";
import type { ElementSnapshot } from "../element/snapshots.js";
import type { ElementKind } from "../element/types.js";
import { deepEqual, mergeRules, sameValue } from "../equality.js";
import { KindMismatchError } from "../errors.js";
import type { RuleConfig, ValidationContext, ValidationsState } from "../validation/types.js";
import { combineResults, type ValidationsTemplate } from "../validation/ValidationsTemplate.js";
import type {
  AdapterFor,
  ControlData,
  ControlValueFor,
  ElementStateFor,
  HeldFor,
  RuleKeyFor,
  RulesFor,
  ValidatedValueFor,
} from "../kind/types.js";
import { validateCustomRules, withCustomRule } from "./customRules.js";
import type { ControlAttributes, ControlInit, ControlState, CustomRule } from "./types.js";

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

  /**
   * The current value, built from the element's state according to the kind: a `boolean` for a checkbox, a
   * `number` for a number input… It is what `setControlValue` accepts. Not to be confused with the element's `value`.
   */
  abstract get controlValue(): ControlValueFor<Kind>;

  /**
   * New current value. The element's property it comes from changes with it (`checked` in a checkbox, whose
   * `value` stays the same), so `data` is always consistent. Never changes `initialControlValue`.
   */
  abstract setControlValue(value: ControlValueFor<Kind>): this;

  /** The kind's validation set: created with this control's rules, it validates `validatedValue`. */
  abstract get validators(): ValidationsTemplate<RulesFor<Kind>, ValidatedValueFor<Kind>>;

  /** `controlValue` as the validation set takes it. The same value, except for a multiple select. */
  protected get validatedValue(): ValidatedValueFor<Kind> {
    return this.controlValue as ValidatedValueFor<Kind>;
  }

  /** The element's own properties that make sense for the kind, with the browser's names. */
  protected abstract get elementState(): ElementStateFor<Kind>;

  /** What the validators need from the element besides the value. */
  protected abstract get context(): ValidationContext;

  /**
   * The rules that the kind's element has as HTML attributes, for `attributes`. The other rules are still validated.
   */
  protected abstract get attributeNames(): readonly (keyof ControlAttributes & RuleKeyFor<Kind>)[];

  /** The attributes that say what the element is. By default the `type` of an input. */
  protected get elementAttributes(): Pick<ControlAttributes, "type" | "multiple"> {
    return { type: this.kind.slice(this.kind.indexOf(":") + 1) };
  }

  /** What an element of another kind has, for example `type="text"`. `undefined` when the element is the right one. */
  protected mismatchOf(snapshot: ElementSnapshot): string | undefined {
    const { type } = this.elementAttributes;
    return "type" in snapshot && snapshot.type !== type ? `type="${snapshot.type}"` : undefined;
  }

  /** The user typed something that the element can't parse, such as "1e" in a number input. */
  protected get isUnreadable(): boolean {
    return false;
  }

  /** Whether two values are the same for this kind. */
  protected isSameValue(a: ControlValueFor<Kind>, b: ControlValueFor<Kind>): boolean {
    return sameValue(a, b);
  }

  // ---- Copies

  /** The only adapter of every kind except a radio group, which overrides whatever uses it. */
  private get adapter(): ElementAdapter<ElementSnapshot> {
    return this.held as unknown as ElementAdapter<ElementSnapshot>;
  }

  protected get hasElement(): boolean {
    return this.adapter.hasElement;
  }

  /** A copy of this control, of its same class, with the given changes. */
  protected copy(changes: ControlChanges<Kind>): this {
    // `{ ...this }` would lose every getter and method, so the copy is created by its own class.
    const Control = this.constructor as new (
      held: HeldFor<Kind>,
      rules: RulesFor<Kind>,
      init: ControlInit<Kind>,
      state: Partial<ControlState<Kind>>,
    ) => this;
    const { held = this.held, rules = this.rules, init = this.init, state } = changes;
    return new Control(held, rules, init, { ...this.state, ...state });
  }

  /**
   * A copy with a new value, or `this` when the value would stay the same. The initial value stays.
   * `missingValue` is the value when no option has it.
   */
  protected withHeld(held: HeldFor<Kind>, missingValue?: ControlValueFor<Kind>): this {
    const next = this.copy({ held, state: { initialControlValue: this.initialControlValue, missingValue } });
    return !this.isUnreadable && this.isSameValue(next.controlValue, this.controlValue) ? this : next;
  }

  /** A copy with a new interaction state, or `this` when it would stay the same. */
  private withInteraction(isFocused: boolean, isTouched: boolean): this {
    if (isFocused === this.isFocused && isTouched === this.isTouched) return this;
    return this.copy({ state: { isFocused, isTouched } });
  }

  // ---- Derived state

  get name(): string {
    return this.init.name;
  }

  get kind(): Kind {
    return this.init.kind;
  }

  /** Whether the initial value is decided: it was set, or an element was read. */
  protected get isInitialValueSet(): boolean {
    return this.state.initialControlValue !== undefined || this.hasElement;
  }

  /** Throws `KindMismatchError` when the element is of another kind. */
  protected checkKind(adapter: AdapterFor<Kind>): void {
    const received = this.mismatchOf(adapter.snapshot);
    if (received !== undefined) throw new KindMismatchError(this.name, this.kind, received);
  }

  get initialControlValue(): ControlValueFor<Kind> {
    return this.state.initialControlValue ?? this.controlValue;
  }

  /** What custom rules and `toPayload` receive: the element's own properties, plus `controlValue`. */
  get data(): ControlData<Kind> {
    return { ...this.elementState, controlValue: this.controlValue };
  }

  /** Rules and custom rules combined: `Invalid > Valid > NotApplicable`. */
  get validationState(): ValidationsState<RuleKeyFor<Kind>> {
    const rules = this.validators.validate(this.validatedValue, this.context);
    const customErrors = validateCustomRules(this.init.customRules, this.data, this.context.disabled);
    const results = [rules.result, ...Object.values(customErrors).map((e) => e.result)];
    return { result: combineResults(results), errorsState: rules.errorsState, customErrors };
  }

  /** Shallow comparison of `controlValue` against `initialControlValue`. Unreadable text is always a change. */
  get hasChanged(): boolean {
    return this.isUnreadable || !this.isSameValue(this.controlValue, this.initialControlValue);
  }

  get isTouched(): boolean {
    return this.state.isTouched ?? false;
  }

  get isFocused(): boolean {
    return this.state.isFocused ?? false;
  }

  /** From the snapshot. A group is disabled when all of its options are. */
  get isDisabled(): boolean {
    return this.context.disabled;
  }

  get attributes(): ControlAttributes {
    const rules = this.rules as Readonly<Record<string, RuleConfig<unknown> | undefined>>;
    const parameters = this.attributeNames
      .filter((name) => rules[name] !== undefined)
      .map((name) => [name, rules[name]?.parameter]);
    return { name: this.name, ...this.elementAttributes, ...Object.fromEntries(parameters) };
  }

  // ---- State changes

  /**
   * Takes a new snapshot of an element. The first one sets `initialControlValue` unless `patchControlValue`
   * or `setInitialControlValue` already did. Groups match the adapter to an option by `value`, and append unknown values.
   * Throws when the snapshot's `type`/`multiple` does not match the declared kind.
   */
  update(adapter: AdapterFor<Kind>): this {
    this.checkKind(adapter);
    const isSameElement = this.hasElement && deepEqual(adapter.snapshot, this.adapter.snapshot);
    if (isSameElement && this.state.missingValue === undefined) return this;
    // The first element decides the initial value, unless it was already set.
    const initial = this.hasElement ? { initialControlValue: this.initialControlValue } : {};
    return this.copy({ held: adapter as unknown as HeldFor<Kind>, state: { ...initial, missingValue: undefined } });
  }

  /**
   * The element was unmounted. Groups drop the matching option. Other kinds keep their value
   * and drop the handle.
   */
  removeElement(_adapter?: AdapterFor<Kind>): this {
    if (!this.hasElement) return this;
    const held = this.adapter.withoutElement() as unknown as HeldFor<Kind>;
    return this.copy({ held, state: { initialControlValue: this.initialControlValue } });
  }

  /** New current value and `initialControlValue`, so the field has not changed any more. */
  patchControlValue(value: ControlValueFor<Kind>): this {
    return this.setControlValue(value).setInitialControlValue(value);
  }

  /** New `initialControlValue`. Never changes the current value. */
  setInitialControlValue(value: ControlValueFor<Kind>): this {
    if (this.isInitialValueSet && this.isSameValue(value, this.initialControlValue)) return this;
    const initialControlValue = Array.isArray(value) ? (Object.freeze([...value]) as unknown as ControlValueFor<Kind>) : value;
    return this.copy({ state: { initialControlValue } });
  }

  /** Restores `initialControlValue` (or the empty value) and clears `isTouched`. Keeps `isFocused` and the rules. */
  reset(): this {
    return this.setControlValue(this.initialControlValue).withInteraction(this.isFocused, false);
  }

  markFocused(): this {
    return this.withInteraction(true, this.isTouched);
  }

  /** Not focused, and touched. */
  markBlurred(): this {
    return this.withInteraction(false, true);
  }

  markTouched(): this {
    return this.withInteraction(this.isFocused, true);
  }

  /** Adds the given rules, or replaces the ones with the same name. `undefined` removes a rule. The rest stay. */
  setRules(changes: RulesFor<Kind>): this {
    const rules = mergeRules(this.rules, changes);
    return deepEqual(rules, this.rules) ? this : this.copy({ rules });
  }

  /** Adds a custom rule, or replaces the one with the same name. */
  setCustomRule(rule: CustomRule<Kind>): this {
    const customRules = withCustomRule(this.init.customRules, rule);
    return deepEqual(customRules, this.init.customRules) ? this : this.copy({ init: { ...this.init, customRules } });
  }

  // ---- Commands

  /**
   * Groups focus the checked option, or else the first enabled one. Without an element, or with a disabled
   * one, which the browser can't focus, it does nothing and returns `false`.
   */
  focusElement(options?: FocusOptions): boolean {
    return !this.isDisabled && this.adapter.focus(options);
  }
}

/** What a copy of a control changes. */
interface ControlChanges<Kind extends ElementKind> {
  readonly held?: HeldFor<Kind>;
  readonly rules?: RulesFor<Kind>;
  readonly init?: ControlInit<Kind>;
  readonly state?: Partial<ControlState<Kind>>;
}
