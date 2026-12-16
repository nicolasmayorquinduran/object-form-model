import type { ElementKind, TagFor } from "../element/types";
import type { ElementsByTag, FrameworkAdapters } from "../element/adapter";
import type { FormControl } from "../control/FormControl";
import type { ValidationResultEnum } from "../validation/types";
import type { ValidatorInput } from "../validation/ValidatorInput";
import type { ControlValueFor, RulesFor } from "../kind/types";

/** Payload values of the other fields that a custom validator declared in `dependsOn`. */
export type DependencyValues<Payload, K extends keyof Payload> = {
  readonly [D in Exclude<keyof Payload, K>]?: Payload[D] | undefined;
};

/**
 * A custom (and optionally cross-field) validator. It runs even when the field is empty, which is
 * what makes conditional rules possible, and it is `NotApplicable` when the field is disabled.
 * Each dependency receives that field's payload value even when that field is invalid; it is
 * `undefined` only when that field is disabled.
 */
export interface CustomValidator<Payload, K extends keyof Payload> {
  /** Key of its entry in the control's `customErrors`. */
  readonly name: string;
  readonly dependsOn?: readonly Exclude<keyof Payload, K>[];
  validate(input: ValidatorInput, dependencies: DependencyValues<Payload, K>): ValidationResultEnum;
  readonly message?: string;
}

/** `canDisable: true` compiles only when the payload type of the field accepts `undefined`. */
export type CanDisable<Payload, K extends keyof Payload> = undefined extends Payload[K] ? boolean : false;

export interface FieldConfig<Payload, K extends keyof Payload, Kind extends ElementKind> {
  readonly kind: Kind;
  /** Turns the normalized input into the type the payload declares for this field. */
  toPayload(input: ValidatorInput): Payload[K];
  /** Only the rules of this kind's validation set. */
  readonly rules?: RulesFor<Kind>;
  readonly validators?: readonly CustomValidator<Payload, K>[];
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

export interface TypedFormConfig<Payload, Elements extends ElementsByTag, Fields extends FieldsConfig<Payload>> {
  /** Supplied by the framework package. */
  readonly adapters: FrameworkAdapters<Elements>;
  readonly fields: Fields;
}

export type ControlsOf<Payload, Fields extends FieldsConfig<Payload>> = {
  readonly [K in keyof Payload]: FormControl<KindOf<Fields[K]>>;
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

export type PartialPayload<Payload> = {
  readonly [K in keyof Payload]: Payload[K] | undefined;
};
