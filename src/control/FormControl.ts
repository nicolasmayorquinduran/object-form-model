import type { ValidationsTemplate } from "../validation/ValidationsTemplate";
import type { ValidationsState } from "../validation/types";
import type { ValidatorInput } from "../validation/ValidatorInput";
import type { ChildrenFormElementI } from "../element/interfaces";
import type { FormControlConfig, FormControlState, formControlI } from "./types";

/**
 * Immutable state of one field. Every operation returns a new instance when something changes and the
 * same instance when nothing does, so frameworks can detect changes by reference.
 *
 * State is derived only from `state` (a frozen snapshot). `elementAdapter` is a handle for imperative
 * actions like focus; it is never read to compute state.
 */
export abstract class FormControl<Payload, K extends keyof Payload, Element>
  implements formControlI<Payload, K, Element>
{
  constructor(
    protected readonly config: FormControlConfig<Payload, K, Element>,
    readonly elementAdapter: ChildrenFormElementI | undefined = undefined,
    protected readonly state?: FormControlState,
  ) {}

  /** The validation set for this element kind. Defined by each concrete subclass. */
  protected abstract readonly validations: ValidationsTemplate | undefined;

  /** Wraps a framework element in this element kind's adapter. Defined by each concrete subclass. */
  protected abstract createAdapter(element: Element): ChildrenFormElementI;

  /**
   * Returns a copy of this subclass with `changes` applied (and optionally a new adapter),
   * or `this` when nothing would change.
   */
  protected with(
    _changes: Partial<FormControlState>,
    _elementAdapter?: ChildrenFormElementI,
  ): this {
    throw new Error("Not implemented");
  }

  get input(): ValidatorInput {
    throw new Error("Not implemented");
  }

  get defaultValue(): Payload[K] | undefined {
    throw new Error("Not implemented");
  }

  get payloadValue(): Payload[K] | undefined {
    throw new Error("Not implemented");
  }

  get validationState(): ValidationsState {
    throw new Error("Not implemented");
  }

  get isTouched(): boolean {
    throw new Error("Not implemented");
  }

  get isFocused(): boolean {
    throw new Error("Not implemented");
  }

  get hasChanged(): boolean {
    throw new Error("Not implemented");
  }

  updateControl(_element: Element): formControlI<Payload, K, Element> {
    throw new Error("Not implemented");
  }

  focus(): formControlI<Payload, K, Element> {
    throw new Error("Not implemented");
  }

  blur(): formControlI<Payload, K, Element> {
    throw new Error("Not implemented");
  }

  click(): formControlI<Payload, K, Element> {
    throw new Error("Not implemented");
  }

  patchValue(_value: Payload[K] | undefined): formControlI<Payload, K, Element> {
    throw new Error("Not implemented");
  }

  setValue(_value: Payload[K] | undefined): formControlI<Payload, K, Element> {
    throw new Error("Not implemented");
  }

  reset(): formControlI<Payload, K, Element> {
    throw new Error("Not implemented");
  }
}
