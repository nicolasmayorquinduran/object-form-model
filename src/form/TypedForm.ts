import type { ElementsByTag } from "../element/adapter";
import type { ValidationResultEnum } from "../validation/types";
import type {
  ControlsOf,
  ElementFor,
  FieldValues,
  FieldsConfig,
  PartialPayload,
  TypedFormConfig,
} from "./types";

/**
 * Immutable aggregate of every field's control. Knows nothing about the DOM or any framework.
 *
 * - **State changes** return a new form, or `this` when nothing changes. A new form reuses every
 *   control that did not change (structural sharing).
 * - **Commands** return `void` and act through the controls' adapters.
 *
 * No field is ever excluded: a required field is always validated, and an optional field is
 * validated once it has a value. Disabled is the only exception (see `FieldConfig.canDisable`).
 * After any value change, the form revalidates the fields that depend on it.
 */
export class TypedForm<Payload, Elements extends ElementsByTag, Fields extends FieldsConfig<Payload>> {
  constructor(
    private readonly config: TypedFormConfig<Payload, Elements, Fields>,
    private readonly controlsState?: ControlsOf<Payload, Fields>,
  ) {}

  // ---- Derived state

  /** Every field combined: `Invalid > Valid > NotApplicable > Undefined`. */
  get isValid(): ValidationResultEnum {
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

  /** `toPayload(control.input)` for every field. `undefined` only when `isValid` is `Invalid`. */
  getPayload(): Payload | undefined {
    throw new Error("Not implemented");
  }

  /** Always an object: invalid and disabled fields are `undefined`. */
  getPartialPayload(): PartialPayload<Payload> {
    throw new Error("Not implemented");
  }

  // ---- State changes

  /** Adapts the element with the reader for its kind's tag, then updates that field's control. */
  updateField<K extends keyof Payload>(_field: K, _element: ElementFor<Payload, Elements, Fields, K>): this {
    throw new Error("Not implemented");
  }

  /** The framework unmounted an element. Groups need the element to know which option left. */
  removeElement<K extends keyof Payload>(_field: K, _element?: ElementFor<Payload, Elements, Fields, K>): this {
    throw new Error("Not implemented");
  }

  markFocused(_field: keyof Payload): this {
    throw new Error("Not implemented");
  }

  markBlurred(_field: keyof Payload): this {
    throw new Error("Not implemented");
  }

  markTouched(_field: keyof Payload): this {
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

  focusField(_field: keyof Payload, _options?: FocusOptions): void {
    throw new Error("Not implemented");
  }

  /** Focuses the first invalid field, in the order of `fields`. */
  focusFirstInvalid(_options?: FocusOptions): void {
    throw new Error("Not implemented");
  }
}

/**
 * Creates a form with `Payload` and `Elements` given explicitly while `Fields` is inferred from
 * the config. TypeScript cannot infer some type arguments while others are given, so the call
 * is split in two. Each field's kind then narrows its rules, its values and its element type.
 *
 * @example
 * const form = createTypedForm<User, ReactElements>()({ adapters: reactAdapters, fields: { ... } });
 */
export function createTypedForm<Payload, Elements extends ElementsByTag>() {
  return <const Fields extends FieldsConfig<Payload>>(
    config: TypedFormConfig<Payload, Elements, Fields>,
  ): TypedForm<Payload, Elements, Fields> => new TypedForm(config);
}
