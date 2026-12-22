import type { ElementKind, ItemKind } from "../element/types";
import type { ElementsByTag, FrameworkAdapters } from "../element/adapter";
import type { FormArrayControl } from "../control/FormArrayControl";
import type { FormControl } from "../control/FormControl";
import type { ArrayItem, ArrayRules } from "../control/types";
import type { ItemKey, ValidationResultEnum } from "../validation/types";
import type { ControlValueFor, RulesFor, TagFor } from "../kind/types";

/** Payload values of every other field. A field that can be disabled already accepts `undefined`. */
export type DependencyValues<Payload, K extends keyof Payload> = {
  readonly [D in Exclude<keyof Payload, K>]: Payload[D];
};

/**
 * A custom (and optionally cross-field) rule. It runs even when the field is empty, which is
 * what makes conditional rules possible, and it is `NotApplicable` when the field is disabled.
 * It re-runs after any value change in the form. `dependencies` holds the payload value of every
 * other field, even when that field is invalid; a disabled field is `undefined`.
 */
export interface CustomRule<Payload, K extends keyof Payload, Kind extends ElementKind> {
  /** Key of its entry in the control's `customErrors`. */
  readonly name: string;
  validate(value: ControlValueFor<Kind>, dependencies: DependencyValues<Payload, K>): ValidationResultEnum;
  readonly message?: string;
}

/** `canDisable: true` compiles only when the payload type of the field accepts `undefined`. */
export type CanDisable<Payload, K extends keyof Payload> = undefined extends Payload[K] ? boolean : false;

export interface FieldConfig<Payload, K extends keyof Payload, Kind extends ElementKind> {
  readonly kind: Kind;
  readonly array?: false;
  /** Only array fields have rules about the list. */
  readonly arrayRules?: never;
  /** Turns the control's value (typed by `kind`) into the type the payload declares for this field. */
  toPayload(value: ControlValueFor<Kind>): Payload[K];
  /** Only the rules of this kind's validation set. */
  readonly rules?: RulesFor<Kind>;
  readonly customRules?: readonly CustomRule<Payload, K, Kind>[];
  /**
   * Declares that this field's element may be disabled. A disabled field is `NotApplicable`, does
   * not block the form, and is `undefined` in the payload. If an element arrives disabled without
   * this flag, `updateField` throws.
   */
  readonly canDisable?: CanDisable<Payload, K>;
}

/** A custom rule about the whole list of an array field. */
export interface ArrayFieldCustomRule<Payload, K extends keyof Payload, Kind extends ItemKind> {
  readonly name: string;
  validate(value: readonly ArrayItem<Kind>[], dependencies: DependencyValues<Payload, K>): ValidationResultEnum;
  readonly message?: string;
}

/** A field that repeats one kind: several emails, a list of checkboxes… */
export interface ArrayFieldConfig<Payload, K extends keyof Payload, Kind extends ItemKind> {
  /** The kind of every item. */
  readonly kind: Kind;
  readonly array: true;
  toPayload(value: readonly ArrayItem<Kind>[]): Payload[K];
  /** The rules of each item. */
  readonly rules?: RulesFor<Kind>;
  /** The rules of the list: how many items must have a value. */
  readonly arrayRules?: ArrayRules;
  readonly customRules?: readonly ArrayFieldCustomRule<Payload, K, Kind>[];
  readonly canDisable?: CanDisable<Payload, K>;
}

/** Union over every kind, discriminated by `kind` and `array`. */
export type FieldConfigFor<Payload, K extends keyof Payload> =
  | { [Kind in ElementKind]: FieldConfig<Payload, K, Kind> }[ElementKind]
  | { [Kind in ItemKind]: ArrayFieldConfig<Payload, K, Kind> }[ItemKind];

export type FieldsConfig<Payload> = {
  readonly [K in keyof Payload]-?: FieldConfigFor<Payload, K>;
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
export type ArrayFieldOf<Payload, Fields extends FieldsConfig<Payload>> = {
  [K in keyof Payload]-?: IsArrayField<Fields[K]> extends true ? K : never;
}[keyof Payload];

export interface TypedFormConfig<
  Payload,
  Elements extends ElementsByTag,
  Fields extends FieldsConfig<Payload>,
> {
  /** Supplied by the framework package. */
  readonly adapters: FrameworkAdapters<Elements>;
  readonly fields: Fields;
}

/** One control per field, typed by its kind. Every field has one, even when it is optional in `Payload`. */
export type ControlsOf<Payload, Fields extends FieldsConfig<Payload>> = {
  readonly [K in keyof Payload]-?: ControlOf<Fields[K]>;
};

/** Values for `setValue`/`patchValue`, typed by each field's kind. */
export type FieldValues<Payload, Fields extends FieldsConfig<Payload>> = {
  readonly [K in keyof Payload]?: FieldValueOf<Fields[K]>;
};

/** The framework element `updateField` accepts for a field, decided by its kind's tag. */
export type ElementFor<
  Payload,
  Elements extends ElementsByTag,
  Fields extends FieldsConfig<Payload>,
  K extends keyof Payload,
> = Elements[TagFor<KindOf<Fields[K]>>];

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
