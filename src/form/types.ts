import type { ElementKind, ItemKind } from "../element/types";
import type { ElementsByTag, FrameworkAdapters } from "../element/adapter";
import type { FormArrayControl } from "../control/FormArrayControl";
import type { FormControl } from "../control/FormControl";
import type { ArrayItem, ArrayRules } from "../control/types";
import type { ItemKey, ValidationResultEnum } from "../validation/types";
import type { ControlValueFor, RulesFor, TagFor } from "../kind/types";

/** What decides the type of a field's value: its kind, and whether it is an array. */
export interface FieldShape {
  readonly kind: ElementKind;
  readonly array?: boolean;
}

export type FieldShapes<Payload> = { readonly [K in keyof Payload]-?: FieldShape };

/** The shapes of a config, from the kinds and the `array` flags inferred separately. */
export type ShapesOf<Payload, Kinds extends { readonly [K in keyof Payload]-?: ElementKind }, Arrays> = {
  readonly [K in keyof Payload]-?: {
    readonly kind: Kinds[K];
    readonly array: K extends keyof Arrays ? ([Arrays[K]] extends [true] ? true : false) : false;
  };
};

/** The current value of every other field, typed by its kind: the same one its own rules receive. */
export type OtherValues<Shapes, K extends PropertyKey> = {
  readonly [D in Exclude<keyof Shapes, K>]: FieldValueOf<Shapes[D]>;
};

/**
 * A custom (and optionally cross-field) rule. It runs even when the field is empty, which is
 * what makes conditional rules possible, and it is `NotApplicable` when the field is disabled.
 * It re-runs after any value change in the form. `others` holds the current value of every other
 * field, even when that field is invalid or disabled. `toPayload` is not involved.
 */
export interface CustomRule<Payload, K extends keyof Payload, Kind extends ElementKind, Shapes = FieldShapes<Payload>> {
  /** Key of its entry in the control's `customErrors`. */
  readonly name: string;
  validate(value: ControlValueFor<Kind>, others: OtherValues<Shapes, K>): ValidationResultEnum;
  readonly message?: string;
}

export interface FieldConfig<Payload, K extends keyof Payload, Kind extends ElementKind, Shapes = FieldShapes<Payload>> {
  readonly kind: Kind;
  readonly array?: false;
  /** Only array fields have rules about the list. */
  readonly arrayRules?: never;
  /**
   * Turns the control's value (typed by `kind`) into the type the payload declares for this field. Not
   * called for an invalid field. Throw a `ToPayloadError` when the value cannot be converted.
   */
  toPayload(value: ControlValueFor<Kind>): Payload[K];
  /** Only the rules of this kind's validation set. */
  readonly rules?: RulesFor<Kind>;
  readonly customRules?: readonly CustomRule<Payload, K, Kind, Shapes>[];
}

/** A custom rule about the whole list of an array field. */
export interface ArrayFieldCustomRule<Payload, K extends keyof Payload, Kind extends ItemKind, Shapes = FieldShapes<Payload>> {
  readonly name: string;
  validate(value: readonly ArrayItem<Kind>[], others: OtherValues<Shapes, K>): ValidationResultEnum;
  readonly message?: string;
}

/** A field that repeats one kind: several emails, a list of checkboxes… */
export interface ArrayFieldConfig<Payload, K extends keyof Payload, Kind extends ItemKind, Shapes = FieldShapes<Payload>> {
  /** The kind of every item. */
  readonly kind: Kind;
  readonly array: true;
  toPayload(value: readonly ArrayItem<Kind>[]): Payload[K];
  /** The rules of each item. */
  readonly rules?: RulesFor<Kind>;
  /** The rules of the list: how many items must have a value. */
  readonly arrayRules?: ArrayRules;
  readonly customRules?: readonly ArrayFieldCustomRule<Payload, K, Kind, Shapes>[];
}

/** Union over every kind, discriminated by `kind` and `array`. */
export type FieldConfigFor<Payload, K extends keyof Payload, Shapes = FieldShapes<Payload>> =
  | { [Kind in ElementKind]: FieldConfig<Payload, K, Kind, Shapes> }[ElementKind]
  | { [Kind in ItemKind]: ArrayFieldConfig<Payload, K, Kind, Shapes> }[ItemKind];

export type FieldsConfig<Payload, Shapes = FieldShapes<Payload>> = {
  readonly [K in keyof Payload]-?: FieldConfigFor<Payload, K, Shapes>;
};

export type KindOf<Field> = Field extends { readonly kind: infer Kind extends ElementKind } ? Kind : never;

/** `Kind` when the field is an array of it; otherwise `never`. */
export type ItemKindOf<Field> = Field extends { readonly array: true; readonly kind: infer Kind extends ItemKind } ? Kind : never;

type IsArrayField<Field> = [ItemKindOf<Field>] extends [never] ? false : true;

/** The control of a field, decided by its config. */
export type ControlOf<Field> = IsArrayField<Field> extends true
  ? FormArrayControl<ItemKindOf<Field>>
  : FormControl<KindOf<Field>>;

/** What `setValue`/`patchValue` take for a field, decided by its config. */
export type FieldValueOf<Field> = IsArrayField<Field> extends true
  ? readonly ArrayItem<ItemKindOf<Field>>[]
  : ControlValueFor<KindOf<Field>>;

/** The extra argument that says which item an element belongs to: required for array fields, absent for the rest. */
export type ItemKeyArg<Field> = IsArrayField<Field> extends true ? [key: ItemKey] : [];

/** What `removeElement` takes besides the field: the item's key for array fields, the element for the rest. */
export type RemovedElementArg<Field, Element> = IsArrayField<Field> extends true ? [key: ItemKey] : [element?: Element];

/** The payload keys whose field is an array. */
export type ArrayFieldOf<Payload, Shapes extends FieldShapes<Payload>> = {
  [K in keyof Payload]-?: IsArrayField<Shapes[K]> extends true ? K : never;
}[keyof Payload];

export interface TypedFormConfig<
  Payload,
  Elements extends ElementsByTag,
  Shapes extends FieldShapes<Payload>,
> {
  /** Supplied by the framework package. */
  readonly adapters: FrameworkAdapters<Elements>;
  readonly fields: FieldsConfig<Payload, Shapes>;
}

/** One control per field, typed by its kind. Every field has one, even when it is optional in `Payload`. */
export type ControlsOf<Payload, Shapes extends FieldShapes<Payload>> = {
  readonly [K in keyof Payload]-?: ControlOf<Shapes[K]>;
};

/** Values for `setValue`/`patchValue`, typed by each field's kind. */
export type FieldValues<Payload, Shapes extends FieldShapes<Payload>> = {
  readonly [K in keyof Payload]?: FieldValueOf<Shapes[K]>;
};

/** The framework element `updateField` accepts for a field, decided by its kind's tag. */
export type ElementFor<
  Payload,
  Elements extends ElementsByTag,
  Shapes extends FieldShapes<Payload>,
  K extends keyof Payload,
> = Elements[TagFor<KindOf<Shapes[K]>>];

/** What `focusFirstInvalid` did, so the app can handle invalid fields that are not rendered. */
export interface FocusInvalidResult<Payload> {
  /** The field that received focus. `undefined` when no invalid field has an element. */
  readonly focused: keyof Payload | undefined;
  /** Invalid fields that came before `focused` (or all of them) but have no element to focus. */
  readonly skipped: readonly (keyof Payload)[];
}

export type PartialPayload<Payload> = {
  readonly [K in keyof Payload]: Payload[K] | undefined;
};

/** The config of one field whose kind is already known. */
export type FieldConfigOf<Payload, K extends keyof Payload, Shapes extends FieldShapes<Payload>> =
  Shapes[K]["array"] extends true
    ? ArrayFieldConfig<Payload, K, Extract<Shapes[K]["kind"], ItemKind>, Shapes>
    : FieldConfig<Payload, K, Shapes[K]["kind"], Shapes>;
