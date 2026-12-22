import type { ElementsByTag } from "../element/adapter";
import type { ItemKey, ValidationResultEnum } from "../validation/types";
import type {
  ArrayFieldOf,
  ControlsOf,
  ElementFor,
  FieldValueOf,
  FieldValues,
  FieldsConfig,
  FocusInvalidResult,
  ItemKeyArg,
  PartialPayload,
  RemovedElementArg,
  TypedFormConfig,
} from "./types";

/**
 * Immutable aggregate of every field's control. Knows nothing about the DOM or any framework.
 *
 * - **State changes** return a new form, or `this` when nothing changes. A new form reuses every
 *   control that did not change (structural sharing).
 * - **Commands** act through the controls' adapters and never change state.
 *
 * No field is ever excluded: a required field is always validated, and an optional field is
 * validated once it has a value. Disabled is the only exception (see `FieldConfig.canDisable`).
 * After any value change, every custom rule re-runs with the other fields' payload values. The form
 * caches each control's payload value, so `toPayload` is not called again for unchanged fields.
 *
 * Create it with `createTypedForm`, which infers `Elements` and `Fields`.
 */
export class TypedForm<Payload, Elements extends ElementsByTag, Fields extends FieldsConfig<Payload>> {
  constructor(
    private readonly config: TypedFormConfig<Payload, Elements, Fields>,
    private readonly controlsState?: ControlsOf<Payload, Fields>,
  ) {}

  // ---- Derived state

  /** Every field combined: `Invalid > Valid > NotApplicable`. */
  get result(): ValidationResultEnum {
    throw new Error("Not implemented");
  }

  get isTouched(): boolean {
    throw new Error("Not implemented");
  }

  get hasChanged(): boolean {
    throw new Error("Not implemented");
  }

  get controls(): ControlsOf<Payload, Fields> {
    throw new Error("Not implemented");
  }

  /** `toPayload(control.value)` for every field. `undefined` only when `result` is `Invalid`. */
  getPayload(): Payload | undefined {
    throw new Error("Not implemented");
  }

  /** Always an object: invalid and disabled fields are `undefined`. */
  getPartialPayload(): PartialPayload<Payload> {
    throw new Error("Not implemented");
  }

  // ---- State changes

  /** Adapts the element with the reader for its kind's tag, then updates that field's control. */
  updateField<K extends keyof Payload>(
    _field: K,
    _element: ElementFor<Payload, Elements, Fields, K>,
    ..._key: ItemKeyArg<Fields[K]>
  ): this {
    throw new Error("Not implemented");
  }

  /**
   * The framework unmounted an element. Array fields take the item's key. Radio groups need the element to
   * know which option left; for other fields it is optional.
   */
  removeElement<K extends keyof Payload>(
    _field: K,
    ..._target: RemovedElementArg<Fields[K], ElementFor<Payload, Elements, Fields, K>>
  ): this {
    throw new Error("Not implemented");
  }

  /** Adds an item at the end of an array field. Without `value`, the item starts empty. */
  addItem<K extends ArrayFieldOf<Payload, Fields>>(
    _field: K,
    _key: ItemKey,
    _value?: FieldValueOf<Fields[K]> extends readonly { readonly value: infer Value }[] ? Value : never,
  ): this {
    throw new Error("Not implemented");
  }

  /** Deletes an item of an array field. Unmounting its element does not. */
  removeItem<K extends ArrayFieldOf<Payload, Fields>>(_field: K, _key: ItemKey): this {
    throw new Error("Not implemented");
  }

  markFocused<K extends keyof Payload>(_field: K, ..._key: ItemKeyArg<Fields[K]>): this {
    throw new Error("Not implemented");
  }

  markBlurred<K extends keyof Payload>(_field: K, ..._key: ItemKeyArg<Fields[K]>): this {
    throw new Error("Not implemented");
  }

  markTouched<K extends keyof Payload>(_field: K, ..._key: ItemKeyArg<Fields[K]>): this {
    throw new Error("Not implemented");
  }

  markAllTouched(): this {
    throw new Error("Not implemented");
  }

  setValue(_values: FieldValues<Payload, Fields>): this {
    throw new Error("Not implemented");
  }

  patchValue(_values: FieldValues<Payload, Fields>): this {
    throw new Error("Not implemented");
  }

  reset(): this {
    throw new Error("Not implemented");
  }

  // ---- Commands

  /** Returns `false` when the field has no element to focus. */
  focusField(_field: keyof Payload, _options?: FocusOptions): boolean {
    throw new Error("Not implemented");
  }

  /**
   * Focuses the first invalid field that has an element, in the order of `fields`. When only
   * unrendered fields are invalid, nothing is focused: `focused` is `undefined` and `skipped` names
   * them, so the app can show them.
   */
  focusFirstInvalid(_options?: FocusOptions): FocusInvalidResult<Payload> {
    throw new Error("Not implemented");
  }
}

/**
 * You give `Payload`; TypeScript infers `Elements` and the exact `fields`, so every field keeps its
 * kind. TypeScript can't infer some type arguments while others are given in the same call, hence
 * the extra `()`.
 *
 * To declare `fields` separately, use `satisfies FieldsConfig<Payload>`: a type annotation would
 * lose each field's kind.
 */
export function createTypedForm<Payload>() {
  return <Elements extends ElementsByTag, const Fields extends FieldsConfig<Payload>>(
    // Without the second part, a field that is not in `Payload` (a typo, for example) would compile.
    config: TypedFormConfig<Payload, Elements, Fields> & {
      readonly fields: { readonly [K in Exclude<keyof Fields, keyof Payload>]: never };
    },
  ): TypedForm<Payload, Elements, Fields> => new TypedForm<Payload, Elements, Fields>(config);
}
