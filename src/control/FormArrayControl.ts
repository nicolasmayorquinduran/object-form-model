import type { ItemKind } from "../element/types";
import type { AdapterFor, ControlValueFor, RulesFor } from "../kind/types";
import type { ItemKey, ValidationsState } from "../validation/types";
import type { FormControl } from "./FormControl";
import type { ArrayControlData, ArrayControlInit, ArrayCustomRule, ArrayItem, ArrayRules } from "./types";

/** An item's key and the control that holds its state. */
export interface ArrayItemControl<Kind extends ItemKind> {
  readonly key: ItemKey;
  readonly control: FormControl<Kind>;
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
    protected readonly state: { readonly initialControlValue?: readonly ArrayItem<Kind>[] } = {},
  ) {}

  // ---- Derived state

  get name(): string {
    return this.init.name;
  }

  /** The kind of every item. */
  get kind(): Kind {
    return this.init.kind;
  }

  get controlValue(): readonly ArrayItem<Kind>[] {
    throw new Error("Not implemented");
  }

  /** What the custom rules about the list and `toPayload` receive. */
  get data(): ArrayControlData<Kind> {
    throw new Error("Not implemented");
  }

  get initialControlValue(): readonly ArrayItem<Kind>[] {
    throw new Error("Not implemented");
  }

  /**
   * `errorsState` and `customErrors` are about the list only; each item's errors are in its own
   * control. `result` combines the list and every item. The list is validated by
   * `MultipleOptionValidations`, which receives a map with the
   * key and value of the items that are not empty, disabled ones included.
   */
  get validationState(): ValidationsState<keyof ArrayRules & string> {
    throw new Error("Not implemented");
  }

  /** An item was added, removed or moved, or its value changed. */
  get hasChanged(): boolean {
    throw new Error("Not implemented");
  }

  /** At least one item is touched. */
  get isTouched(): boolean {
    throw new Error("Not implemented");
  }

  get isFocused(): boolean {
    throw new Error("Not implemented");
  }

  /** There are items, and all of them are disabled. */
  get isDisabled(): boolean {
    throw new Error("Not implemented");
  }

  // ---- State changes

  /** Adds an item at the end. Without `value`, the item starts empty. Throws `DuplicateKeyError` when the key already exists. */
  addItem(_key: ItemKey, _value?: ControlValueFor<Kind>): this {
    throw new Error("Not implemented");
  }

  /** The only way to delete an item, besides `setControlValue`, `patchControlValue` and `reset`. */
  removeItem(_key: ItemKey): this {
    throw new Error("Not implemented");
  }

  /**
   * Takes a new snapshot of an item's element. An unknown key adds the item, and also adds it to
   * `initialControlValue` unless `patchControlValue` or `setInitialControlValue` was called: that is how a list of checkboxes is first read.
   */
  update(_key: ItemKey, _adapter: AdapterFor<Kind>): this {
    throw new Error("Not implemented");
  }

  /** The item's element was unmounted. The item keeps its value. */
  removeElement(_key: ItemKey): this {
    throw new Error("Not implemented");
  }

  /** Replaces the whole list, order included. Items are matched by key and keep their state. */
  setControlValue(_value: readonly ArrayItem<Kind>[]): this {
    throw new Error("Not implemented");
  }

  /** Replaces the whole list and `initialControlValue`. */
  patchControlValue(_value: readonly ArrayItem<Kind>[]): this {
    throw new Error("Not implemented");
  }

  /** New `initialControlValue`. Never changes the items. */
  setInitialControlValue(_value: readonly ArrayItem<Kind>[]): this {
    throw new Error("Not implemented");
  }

  reset(): this {
    throw new Error("Not implemented");
  }

  markFocused(_key: ItemKey): this {
    throw new Error("Not implemented");
  }

  markBlurred(_key: ItemKey): this {
    throw new Error("Not implemented");
  }

  /** Without a key, every item. */
  markTouched(_key?: ItemKey): this {
    throw new Error("Not implemented");
  }

  /** Like `FormControl.setRules`, for every item: the current ones and those added later. */
  setRules(_rules: RulesFor<Kind>): this {
    throw new Error("Not implemented");
  }

  /** Like `setRules`, for the rules of the list. */
  setArrayRules(_rules: ArrayRules): this {
    throw new Error("Not implemented");
  }

  /** Adds a custom rule about the list, or replaces the one with the same name. */
  setCustomRule(_rule: ArrayCustomRule<Kind>): this {
    throw new Error("Not implemented");
  }

  // ---- Commands

  /** Without a key: the first invalid item that has an element, or else the first item that has one. */
  focusElement(_key?: ItemKey, _options?: FocusOptions): boolean {
    throw new Error("Not implemented");
  }
}
