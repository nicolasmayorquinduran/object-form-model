import type { ValidationsTemplate } from "../validation/ValidationsTemplate";
import type { ValidationsState } from "../validation/types";
import type { ChildrenFormElementI } from "../element/interfaces";
import type { FormControlConfig, formControlI } from "./types";

export abstract class FormControl<Payload, K extends keyof Payload, Element>
  implements formControlI<Payload, K, Element>
{
  constructor(protected readonly config: FormControlConfig<Payload, K, Element>) {}

  /** The validation set for this element kind. Defined by each concrete subclass. */
  protected abstract readonly validations: ValidationsTemplate | undefined;

  /** The element adapter for this element kind. Defined by each concrete subclass. */
  abstract readonly elementAdapter: ChildrenFormElementI;

  /** Creates a fresh instance of this subclass with the same config. Required for updateControl. */
  abstract createInstance(): formControlI<Payload, K, Element>;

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
