import type { ItemKind } from "../element/types.js";
import type { AdapterFor, ControlValueFor, RulesFor } from "../kind/types.js";
import { ValidationResultEnum, type ErrorState, type ItemKey, type ValidationsState } from "../validation/types.js";
import { combineResults } from "../validation/ValidationsTemplate.js";
import { MultipleOptionValidations } from "../validation/sets/MultipleOptionValidations.js";
import { deepEqual, mergeRules, sameValue } from "../equality.js";
import { DuplicateKeyError } from "../errors.js";
import { createControl } from "../kind/createControl.js";
import { validateCustomRules, withCustomRule } from "./customRules.js";
import type { FormControl } from "./FormControl.js";
import type { ArrayControlData, ArrayControlInit, ArrayCustomRule, ArrayItem, ArrayRules } from "./types.js";

/** An item's key and the control that holds its state. */
export interface ArrayItemControl<Kind extends ItemKind> {
  readonly key: ItemKey;
  readonly control: FormControl<Kind>;
}

interface ArrayControlState<Kind extends ItemKind> {
  readonly initialControlValue?: readonly ArrayItem<Kind>[];
  /** `patchControlValue` or `setInitialControlValue` decided it: items read later are not added to it. */
  readonly isInitialValueSet?: boolean;
}

/**
 * Immutable state of an array field: a list of items of one kind, such as several emails or a list
 * of checkboxes. Each item has its own `FormControl`, which validates it with its kind's set. This
 * control only adds the rules about the list.
 *
 * As in `FormControl`, state changes return a new control, or `this` when nothing changes, and items
 * that did not change keep their control.
 */
export class FormArrayControl<Kind extends ItemKind> {
  constructor(
    readonly items: readonly ArrayItemControl<Kind>[],
    protected readonly init: ArrayControlInit<Kind>,
    protected readonly state: ArrayControlState<Kind> = {},
  ) {}

  /** A copy of this control with the given changes. */
  private copy(changes: {
    readonly items?: readonly ArrayItemControl<Kind>[];
    readonly init?: ArrayControlInit<Kind>;
    readonly state?: ArrayControlState<Kind>;
  }): this {
    const { items = this.items, init = this.init, state = this.state } = changes;
    return new FormArrayControl(items, init, state) as this;
  }

  /** The item's control, or a new one that is empty. */
  private controlOf(key: ItemKey): FormControl<Kind> {
    const { kind, name, rules } = this.init;
    return this.items.find((item) => item.key === key)?.control ?? createControl(rules, { kind, name });
  }

  /** `change` applied to the control of each item, or only to the one with `key`. */
  private changeItems(change: (control: FormControl<Kind>) => FormControl<Kind>, key?: ItemKey): this {
    const items = this.items.map((item) => {
      const control = key === undefined || item.key === key ? change(item.control) : item.control;
      return control === item.control ? item : { key: item.key, control };
    });
    return sameValue(items, this.items) ? this : this.copy({ items });
  }

  private checkKeys(value: readonly ArrayItem<Kind>[]): void {
    const keys = value.map((item) => item.key);
    const repeated = keys.find((key, i) => keys.indexOf(key) !== i);
    if (repeated !== undefined) throw new DuplicateKeyError(this.name, repeated);
  }

  // ---- Derived state

  get name(): string {
    return this.init.name;
  }

  /** The kind of every item. */
  get kind(): Kind {
    return this.init.kind;
  }

  get controlValue(): readonly ArrayItem<Kind>[] {
    return this.items.map(({ key, control }) => ({ key, controlValue: control.controlValue }));
  }

  /** What the custom rules about the list and `toPayload` receive. */
  get data(): ArrayControlData<Kind> {
    return {
      controlValue: this.controlValue,
      items: this.items.map(({ key, control }) => ({ ...control.data, key })),
      disabled: this.isDisabled,
    };
  }

  get initialControlValue(): readonly ArrayItem<Kind>[] {
    return this.state.initialControlValue ?? [];
  }

  /**
   * `errorsState` and `customErrors` are about the list only; each item's errors are in its own
   * control. `result` combines the list and every item. The list is validated by
   * `MultipleOptionValidations`, which receives a map with the
   * key and value of the items that are not empty, disabled ones included.
   */
  get validationState(): ValidationsState<keyof ArrayRules & string> {
    const filled = this.items.filter(({ control }) => !isEmpty(control));
    const { errorsState } = new MultipleOptionValidations(this.init.arrayRules).validate(
      new Map(filled.map(({ key, control }) => [key, control.controlValue])),
      { disabled: this.isDisabled, available: this.items.map(({ key }) => key) },
    );
    // Every key is available, so the built-in `type` check says nothing about a list.
    const { type: _type, ...listErrors } = errorsState;
    const customErrors = validateCustomRules(this.init.customRules, this.data, this.isDisabled);
    const errors: ErrorState[] = [...Object.values(listErrors), ...Object.values(customErrors)];
    const results = [...errors, ...this.items.map(({ control }) => control.validationState)].map(({ result }) => result);
    return { result: combineResults(results), errorsState: listErrors, customErrors };
  }

  /** An item was added, removed or moved, or its value changed. */
  get hasChanged(): boolean {
    return !sameList(this.controlValue, this.initialControlValue) || this.items.some(({ control }) => isUnreadable(control));
  }

  /** At least one item is touched. */
  get isTouched(): boolean {
    return this.items.some(({ control }) => control.isTouched);
  }

  get isFocused(): boolean {
    return this.items.some(({ control }) => control.isFocused);
  }

  /** There are items, and all of them are disabled. */
  get isDisabled(): boolean {
    return this.items.length > 0 && this.items.every(({ control }) => control.isDisabled);
  }

  // ---- State changes

  /** Adds an item at the end. Without `value`, the item starts empty. Throws `DuplicateKeyError` when the key already exists. */
  addItem(key: ItemKey, value?: ControlValueFor<Kind>): this {
    if (this.items.some((item) => item.key === key)) throw new DuplicateKeyError(this.name, key);
    const empty = this.controlOf(key);
    const control = value === undefined ? empty : empty.setControlValue(value);
    return this.copy({ items: [...this.items, { key, control }] });
  }

  /** The only way to delete an item, besides `setControlValue`, `patchControlValue` and `reset`. */
  removeItem(key: ItemKey): this {
    const items = this.items.filter((item) => item.key !== key);
    return items.length === this.items.length ? this : this.copy({ items });
  }

  /**
   * Takes a new snapshot of an item's element. An unknown key adds the item, and also adds it to
   * `initialControlValue` unless `patchControlValue` or `setInitialControlValue` was called: that is how a list of checkboxes is first read.
   */
  update(key: ItemKey, adapter: AdapterFor<Kind>): this {
    if (this.items.some((item) => item.key === key)) return this.changeItems((control) => control.update(adapter), key);
    const control = this.controlOf(key).update(adapter);
    const initialControlValue = [...this.initialControlValue, { key, controlValue: control.controlValue }];
    return this.copy({
      items: [...this.items, { key, control }],
      state: this.state.isInitialValueSet ? this.state : { initialControlValue },
    });
  }

  /** The item's element was unmounted. The item keeps its value. */
  removeElement(key: ItemKey): this {
    return this.changeItems((control) => control.removeElement(), key);
  }

  /** Replaces the whole list, order included. Items are matched by key and keep their state. */
  setControlValue(value: readonly ArrayItem<Kind>[]): this {
    this.checkKeys(value);
    const items = value.map(({ key, controlValue }) => ({ key, control: this.controlOf(key).setControlValue(controlValue) }));
    const isSame = items.length === this.items.length && items.every(({ key, control }, i) => {
      const current = this.items[i];
      return key === current?.key && control === current.control;
    });
    return isSame ? this : this.copy({ items });
  }

  /** Replaces the whole list and `initialControlValue`. */
  patchControlValue(value: readonly ArrayItem<Kind>[]): this {
    return this.setControlValue(value)
      .changeItems((control) => control.setInitialControlValue(control.controlValue))
      .setInitialControlValue(value);
  }

  /** New `initialControlValue`. Never changes the items. */
  setInitialControlValue(value: readonly ArrayItem<Kind>[]): this {
    this.checkKeys(value);
    if (this.state.isInitialValueSet && sameList(value, this.initialControlValue)) return this;
    return this.copy({ state: { initialControlValue: [...value], isInitialValueSet: true } });
  }

  reset(): this {
    return this.setControlValue(this.initialControlValue).changeItems((control) =>
      // Its value is already the initial one of the list: only the interaction state is left to clear.
      control.setInitialControlValue(control.controlValue).reset(),
    );
  }

  markFocused(key: ItemKey): this {
    return this.changeItems((control) => control.markFocused(), key);
  }

  markBlurred(key: ItemKey): this {
    return this.changeItems((control) => control.markBlurred(), key);
  }

  /** Without a key, every item. */
  markTouched(key?: ItemKey): this {
    return this.changeItems((control) => control.markTouched(), key);
  }

  /** Like `FormControl.setRules`, for every item: the current ones and those added later. */
  setRules(changes: RulesFor<Kind>): this {
    const rules = mergeRules(this.init.rules, changes);
    if (deepEqual(rules, this.init.rules)) return this;
    return this.changeItems((control) => control.setRules(changes)).copy({ init: { ...this.init, rules } });
  }

  /** Like `setRules`, for the rules of the list. */
  setArrayRules(changes: ArrayRules): this {
    const arrayRules = mergeRules(this.init.arrayRules, changes);
    return deepEqual(arrayRules, this.init.arrayRules) ? this : this.copy({ init: { ...this.init, arrayRules } });
  }

  /** Adds a custom rule about the list, or replaces the one with the same name. */
  setCustomRule(rule: ArrayCustomRule<Kind>): this {
    const customRules = withCustomRule(this.init.customRules, rule);
    return deepEqual(customRules, this.init.customRules) ? this : this.copy({ init: { ...this.init, customRules } });
  }

  // ---- Commands

  /** Without a key: the first invalid item that has an element, or else the first enabled item that has one. */
  focusElement(key?: ItemKey, options?: FocusOptions): boolean {
    const items = key === undefined ? this.items : this.items.filter((item) => item.key === key);
    const isInvalid = ({ control }: ArrayItemControl<Kind>) => control.validationState.result === ValidationResultEnum.Invalid;
    // `focusElement` returns `false` without focusing anything when the item has no element, or a disabled one.
    const byPriority = [...items.filter(isInvalid), ...items.filter((item) => !isInvalid(item))];
    return byPriority.some(({ control }) => control.focusElement(options));
  }
}

/** The user typed something that the element can't parse. Only number and time kinds have it. */
function isUnreadable<Kind extends ItemKind>(control: FormControl<Kind>): boolean {
  const { data } = control;
  return "badInput" in data && data.badInput === true;
}

/** Whether an item has no value, so the rules of the list don't count it. */
function isEmpty<Kind extends ItemKind>(control: FormControl<Kind>): boolean {
  const value: unknown = control.controlValue;
  if (isUnreadable(control)) return false;
  if (Array.isArray(value)) return !value.some((item) => !(item instanceof File) || item.name !== "");
  return value === "" || value === false || Number.isNaN(value);
}

/** The same items, with the same keys and values, in the same order. */
function sameList<Kind extends ItemKind>(a: readonly ArrayItem<Kind>[], b: readonly ArrayItem<Kind>[]): boolean {
  return a.length === b.length && a.every(({ key, controlValue }, i) => key === b[i]?.key && sameValue(controlValue, b[i]?.controlValue));
}
