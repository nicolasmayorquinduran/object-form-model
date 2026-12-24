import type { FormControl } from "../control/FormControl.js";
import type { ElementKind, ElementTag, ItemKind } from "../element/types.js";
import type { ElementAdapter, ElementsByTag, FrameworkAdapters } from "../element/adapter.js";
import type { ElementSnapshot } from "../element/snapshots.js";
import { PayloadError, ToPayloadError, type PayloadErrorReason } from "../errors.js";
import { kinds } from "../kind/registry.js";
import type { ControlValueFor } from "../kind/types.js";
import { ValidationResultEnum, type ItemKey } from "../validation/types.js";
import { combineResults } from "../validation/ValidationsTemplate.js";
import { reasonsOf } from "./reasons.js";
import { createState, isArrayControl, settle, type AnyArrayControl, type AnyControl, type FormState } from "./state.js";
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
} from "./types.js";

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
  private readonly state: FormState;

  /** `state` is only given when a form copies itself. */
  constructor(
    private readonly config: TypedFormConfig<Payload, Elements, Shapes>,
    state?: FormState,
  ) {
    this.state = state ?? createState(config);
  }

  // ---- Derived state

  /** Every field combined: `Invalid > Valid > NotApplicable`. */
  get result(): ValidationResultEnum {
    return combineResults(this.allControls.map((control) => control.validationState.result));
  }

  get isTouched(): boolean {
    return this.allControls.some((control) => control.isTouched);
  }

  get hasChanged(): boolean {
    return this.allControls.some((control) => control.hasChanged);
  }

  get controls(): ControlsOf<Payload, Shapes> {
    return this.state.controls as unknown as ControlsOf<Payload, Shapes>;
  }

  /**
   * The complete payload, or a `PayloadError` (returned, not thrown) with every reason why it cannot be
   * created: the rules that fail, such as `required`, and the values that `toPayload` could not convert.
   */
  getPayload(): Payload | PayloadError {
    const conversions = this.names.map((name) => [name, this.convert(name)] as const);
    const reasons = conversions.flatMap(([, conversion]) => conversion.reasons);
    if (reasons.length > 0) return new PayloadError(reasons);
    return Object.fromEntries(conversions.map(([name, { value }]) => [name, value])) as Payload;
  }

  /** Always an object: fields that are invalid, or that `toPayload` could not convert, are `undefined`. */
  getPartialPayload(): PartialPayload<Payload> {
    return Object.fromEntries(this.names.map((name) => [name, this.convert(name).value])) as PartialPayload<Payload>;
  }

  // ---- State changes

  /** Adapts the element with the reader for its kind's tag, then updates that field's control. */
  updateField<K extends keyof Payload>(
    field: K,
    element: ElementFor<Payload, Elements, Shapes, K>,
    ...key: ItemKeyArg<Shapes[K]>
  ): this {
    return this.changeField(field, (control) => control.update(...key, this.read(field, element)));
  }

  /**
   * The framework unmounted an element. Array fields take the item's key. Radio groups need the element to
   * know which option left: without it, the whole group is hidden and keeps its value. For other fields it is optional.
   */
  removeElement<K extends keyof Payload>(
    field: K,
    ...[target]: RemovedElementArg<Shapes[K], ElementFor<Payload, Elements, Shapes, K>>
  ): this {
    const isElement = target !== undefined && !isArrayControl(this.controlOf(field));
    return this.changeField(field, (control) => control.removeElement(isElement ? this.read(field, target) : target));
  }

  /** Adds an item at the end of an array field. Without `value`, the item starts empty. */
  addItem<K extends ArrayFieldOf<Payload, Shapes>>(
    field: K,
    key: ItemKey,
    value?: FieldValueOf<Shapes[K]> extends readonly { readonly controlValue: infer Value }[] ? Value : never,
  ): this {
    return this.changeList(field, (list) => list.addItem(key, value as ControlValueFor<ItemKind> | undefined));
  }

  /** Deletes an item of an array field. Unmounting its element does not. */
  removeItem<K extends ArrayFieldOf<Payload, Shapes>>(field: K, key: ItemKey): this {
    return this.changeList(field, (list) => list.removeItem(key));
  }

  markFocused<K extends keyof Payload>(field: K, ...[key]: ItemKeyArg<Shapes[K]>): this {
    return this.changeField(field, (control) => control.markFocused(key));
  }

  markBlurred<K extends keyof Payload>(field: K, ...[key]: ItemKeyArg<Shapes[K]>): this {
    return this.changeField(field, (control) => control.markBlurred(key));
  }

  markTouched<K extends keyof Payload>(field: K, ...[key]: ItemKeyArg<Shapes[K]>): this {
    return this.changeField(field, (control) => control.markTouched(key));
  }

  markAllTouched(): this {
    return this.changeAll((control) => control.markTouched());
  }

  setControlValue(values: FieldValues<Payload, Shapes>): this {
    return this.changeValues(values, (control, value) => control.setControlValue(value));
  }

  /** New current and initial values of the given fields. */
  patchControlValue(values: FieldValues<Payload, Shapes>): this {
    return this.changeValues(values, (control, value) => control.patchControlValue(value));
  }

  /** New initial values of the given fields. Never changes their current values. */
  setInitialControlValue(values: FieldValues<Payload, Shapes>): this {
    return this.changeValues(values, (control, value) => control.setInitialControlValue(value));
  }

  reset(): this {
    return this.changeAll((control) => control.reset());
  }

  // ---- Commands

  /** Returns `false` when the field has no element to focus. */
  focusField(field: keyof Payload, options?: FocusOptions): boolean {
    const control: unknown = this.controlOf(field);
    if (isArrayControl(control)) return control.focusElement(undefined, options);
    return (control as FormControl<ElementKind>).focusElement(options);
  }

  /**
   * Focuses the first invalid field that has an element, in the order of `fields`. When only
   * unrendered fields are invalid, nothing is focused: `focused` is `undefined` and `skipped` names
   * them, so the app can show them.
   */
  focusFirstInvalid(options?: FocusOptions): FocusInvalidResult<Payload> {
    const skipped: (keyof Payload)[] = [];
    for (const name of this.names) {
      if (this.controlOf(name).validationState.result !== ValidationResultEnum.Invalid) continue;
      if (this.focusField(name, options)) return { focused: name, skipped };
      skipped.push(name);
    }
    return { focused: undefined, skipped };
  }

  // ---- Internal

  /** The names of the fields, in the order of `fields`. */
  private get names(): readonly (keyof Payload & string)[] {
    return Object.keys(this.config.fields) as (keyof Payload & string)[];
  }

  private get allControls(): readonly AnyControl[] {
    return Object.values(this.state.controls);
  }

  private controlOf(field: keyof Payload): AnyControl {
    // Every field of the config has a control.
    return this.state.controls[field as string] as AnyControl;
  }

  /** The adapter of an element, from the reader for its field's tag. */
  private read(field: keyof Payload, element: unknown): ElementAdapter<ElementSnapshot> {
    const { tag } = kinds[this.config.fields[field].kind];
    // `ElementFor` already checked that the element is the one that this reader takes.
    const readers = this.config.adapters as Readonly<Record<ElementTag, (element: unknown) => ElementAdapter<ElementSnapshot>>>;
    return readers[tag](element);
  }

  /** A form with these controls instead, once the subscriptions have run. `this` when they are the same ones. */
  private withControls(changes: Readonly<Record<string, AnyControl>>): this {
    const isSame = Object.entries(changes).every(([name, control]) => control === this.state.controls[name]);
    if (isSame) return this;
    const state = settle({ ...this.state, controls: { ...this.state.controls, ...changes } });
    return new TypedForm(this.config, state) as this;
  }

  private changeField(field: keyof Payload, change: (control: AnyControl) => AnyControl): this {
    return this.withControls({ [field]: change(this.controlOf(field)) });
  }

  private changeList(field: keyof Payload, change: (list: AnyArrayControl) => AnyArrayControl): this {
    // `ArrayFieldOf` already checked that the field is a list.
    return this.changeField(field, (control) => change(control as unknown as AnyArrayControl) as unknown as AnyControl);
  }

  private changeAll(change: (control: AnyControl) => AnyControl): this {
    return this.withControls(Object.fromEntries(this.names.map((name) => [name, change(this.controlOf(name))])));
  }

  /** `change` for each field that has a value in `values`. */
  private changeValues(
    values: FieldValues<Payload, Shapes>,
    change: (control: AnyControl, value: unknown) => AnyControl,
  ): this {
    const given = this.names.filter((name) => values[name] !== undefined);
    return this.withControls(Object.fromEntries(given.map((name) => [name, change(this.controlOf(name), values[name])])));
  }

  /** The value of one field for the payload, or the reasons why it has none. */
  private convert(field: keyof Payload & string): Conversion {
    const control = this.controlOf(field);
    if (control.validationState.result === ValidationResultEnum.Invalid) return { reasons: reasonsOf(field, control) };
    // The config and the control of a field always have the same kind.
    const config = this.config.fields[field] as { toPayload(data: unknown): unknown };
    try {
      return { value: config.toPayload(control.data), reasons: [] };
    } catch (error) {
      if (!(error instanceof ToPayloadError)) throw error;
      return { reasons: [{ field, rule: "toPayload", ...(error.message !== "" && { message: error.message }) }] };
    }
  }
}

/** What `toPayload` returned, or why there is no value. */
interface Conversion {
  readonly value?: unknown;
  readonly reasons: readonly PayloadErrorReason[];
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
