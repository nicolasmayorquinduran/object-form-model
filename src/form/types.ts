import type { ElementKind } from "../element/types";
import type { FormControlConfig, FormControlState, formControlI } from "../control/types";
import type { FormControl } from "../control/FormControl";
import type { ChildrenFormElementI } from "../element/interfaces";

export type ControlConstructor = new (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  config: FormControlConfig<any, any, any>,
  elementAdapter?: ChildrenFormElementI,
  state?: FormControlState,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
) => FormControl<any, any, any>;

/** Maps each ElementKind to the FormControl subclass that handles it. Provided by framework adapters. */
export type ControlConstructors = Partial<Record<ElementKind, ControlConstructor>>;

export interface TypedFormConfig<Payload> {
  /** Registry of FormControl subclasses keyed by element kind. */
  controlConstructors: ControlConstructors;
  /** Per-field configuration, keyed by Payload property. */
  fieldsConfig: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [K in keyof Payload]: FormControlConfig<Payload, K, any>;
  };
}

export interface TypedFormI<Payload> {
  readonly isValid: boolean;
  readonly isTouched: boolean;
  readonly hasChanged: boolean;
  readonly fields: { [K in keyof Payload]: formControlI<Payload, K, unknown> };
  readonly payload: Payload | undefined;
  readonly partialPayload: PartialPayload<Payload>;

  updateField(field: keyof Payload, element: unknown): TypedFormI<Payload>;
  focus(field: keyof Payload): TypedFormI<Payload>;
  blur(field: keyof Payload): TypedFormI<Payload>;
  click(field: keyof Payload): TypedFormI<Payload>;
  patchValue(values: PatchValues<Payload>): TypedFormI<Payload>;
  setValue(values: SetValues<Payload>): TypedFormI<Payload>;
  reset(): TypedFormI<Payload>;
}

export type PartialPayload<Payload> = {
  [K in keyof Payload]: Payload[K] | undefined;
};

export type PatchValues<Payload> = {
  [K in keyof Payload]?: Payload[K] | undefined;
};

export type SetValues<Payload> = {
  [K in keyof Payload]?: Payload[K] | undefined;
};
