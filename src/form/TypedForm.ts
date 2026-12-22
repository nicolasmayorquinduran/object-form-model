import type { ElementKind } from "../element/types";
import type { ElementsByTag, FrameworkAdapters } from "../element/adapter";
import type { PayloadError } from "../errors";
import type { ItemKey, ValidationResultEnum } from "../validation/types";
import type {
  ArrayFieldOf,
  ControlsOf,
  ElementFor,
  FieldValueOf,
  FieldValues,
  FieldConfigOf,
  FieldShapes,
  FocusInvalidResult,
  ItemKeyArg,
  PartialPayload,
  RemovedElementArg,
  ShapesOf,
  Subscriptions,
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
 * validated once it has a value. A disabled field is not validated, but keeps its value in the payload.
 * After any change, the subscriptions of the fields that depend on it run before the new form is
 * returned, until nothing else changes. They can never see a half-updated form. Validation never uses the payload: only `getPayload` and `getPartialPayload` call `toPayload`.
 *
 * Create it with `createTypedForm`, which infers `Elements` and `Shapes`.
 */
export class TypedForm<Payload, Elements extends ElementsByTag, Shapes extends FieldShapes<Payload>> {
  constructor(
    private readonly config: TypedFormConfig<Payload, Elements, Shapes>,
    private readonly controlsState?: ControlsOf<Payload, Shapes>,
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

  get controls(): ControlsOf<Payload, Shapes> {
    throw new Error("Not implemented");
  }

  /**
   * The complete payload, or a `PayloadError` (returned, not thrown) with every reason why it cannot be
   * created: the rules that fail, such as `required`, and the values that `toPayload` could not convert.
   */
  getPayload(): Payload | PayloadError {
    throw new Error("Not implemented");
  }

  /** Always an object: fields that are invalid, or that `toPayload` could not convert, are `undefined`. */
  getPartialPayload(): PartialPayload<Payload> {
    throw new Error("Not implemented");
  }

  // ---- State changes

  /** Adapts the element with the reader for its kind's tag, then updates that field's control. */
  updateField<K extends keyof Payload>(
    _field: K,
    _element: ElementFor<Payload, Elements, Shapes, K>,
    ..._key: ItemKeyArg<Shapes[K]>
  ): this {
    throw new Error("Not implemented");
  }

  /**
   * The framework unmounted an element. Array fields take the item's key. Radio groups need the element to
   * know which option left; for other fields it is optional.
   */
  removeElement<K extends keyof Payload>(
    _field: K,
    ..._target: RemovedElementArg<Shapes[K], ElementFor<Payload, Elements, Shapes, K>>
  ): this {
    throw new Error("Not implemented");
  }

  /** Adds an item at the end of an array field. Without `value`, the item starts empty. */
  addItem<K extends ArrayFieldOf<Payload, Shapes>>(
    _field: K,
    _key: ItemKey,
    _value?: FieldValueOf<Shapes[K]> extends readonly { readonly controlValue: infer Value }[] ? Value : never,
  ): this {
    throw new Error("Not implemented");
  }

  /** Deletes an item of an array field. Unmounting its element does not. */
  removeItem<K extends ArrayFieldOf<Payload, Shapes>>(_field: K, _key: ItemKey): this {
    throw new Error("Not implemented");
  }

  markFocused<K extends keyof Payload>(_field: K, ..._key: ItemKeyArg<Shapes[K]>): this {
    throw new Error("Not implemented");
  }

  markBlurred<K extends keyof Payload>(_field: K, ..._key: ItemKeyArg<Shapes[K]>): this {
    throw new Error("Not implemented");
  }

  markTouched<K extends keyof Payload>(_field: K, ..._key: ItemKeyArg<Shapes[K]>): this {
    throw new Error("Not implemented");
  }

  markAllTouched(): this {
    throw new Error("Not implemented");
  }

  setControlValue(_values: FieldValues<Payload, Shapes>): this {
    throw new Error("Not implemented");
  }

  /** New current and initial values of the given fields. */
  patchControlValue(_values: FieldValues<Payload, Shapes>): this {
    throw new Error("Not implemented");
  }

  /** New initial values of the given fields. Never changes their current values. */
  setInitialControlValue(_values: FieldValues<Payload, Shapes>): this {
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
 * You give `Payload`; TypeScript infers `Elements` and the kind of every field. TypeScript can't infer
 * some type arguments while others are given in the same call, hence the extra `()`.
 *
 * To declare `fields` separately, use `satisfies FieldsConfig<Payload>`: a type annotation would
 * lose each field's kind.
 */
export function createTypedForm<Payload>() {
  return <
    Elements extends ElementsByTag,
    Kinds extends { readonly [K in keyof Payload]-?: ElementKind },
    Arrays extends { readonly [K in keyof Kinds]?: unknown },
    // `kind` and `array` are inferred one by one, before TypeScript looks at the functions. That is how
    // `subscriptions` knows the type of every field, even when it is written before `fields`.
  >(config: {
    readonly adapters: FrameworkAdapters<Elements>;
    readonly fields: { readonly [K in keyof Kinds]: { readonly kind: Kinds[K] } } & {
      readonly [K in keyof Arrays]: { readonly array?: Arrays[K] };
    } & { readonly [K in keyof Payload]-?: FieldConfigOf<Payload, K, ShapesOf<Payload, Kinds, Arrays>> };
    readonly subscriptions?: Subscriptions<Payload, ShapesOf<Payload, Kinds, Arrays>>;
  }): TypedForm<Payload, Elements, ShapesOf<Payload, Kinds, Arrays>> =>
    new TypedForm(config as TypedFormConfig<Payload, Elements, ShapesOf<Payload, Kinds, Arrays>>);
}
