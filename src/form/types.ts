import type { ElementKind } from "../element/types";
import type { ElementsByTag, FrameworkAdapters } from "../element/adapter";
import type { FormControl } from "../control/FormControl";
import type { ValidationResultEnum } from "../validation/types";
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

/** Union of `FieldConfig` over every kind, discriminated by `kind`. */
export type FieldConfigFor<Payload, K extends keyof Payload> = {
  [Kind in ElementKind]: FieldConfig<Payload, K, Kind>;
}[ElementKind];

export type FieldsConfig<Payload> = {
  readonly [K in keyof Payload]-?: FieldConfigFor<Payload, K>;
};

export type KindOf<Field> = Field extends { readonly kind: infer Kind extends ElementKind } ? Kind : never;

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
  readonly [K in keyof Payload]-?: FormControl<KindOf<Fields[K]>>;
};

/** Values for `setValue`/`patchValue`, typed by each field's kind. */
export type FieldValues<Payload, Fields extends FieldsConfig<Payload>> = {
  readonly [K in keyof Payload]?: ControlValueFor<KindOf<Fields[K]>>;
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
