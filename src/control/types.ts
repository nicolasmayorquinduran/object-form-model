import type { ValidationsTemplateConfig } from "../validation/ValidationsTemplate";
import type { ValidationsState } from "../validation/types";
import type { ChildrenFormElementI } from "../element/interfaces";

export interface FormControlConfig<Payload, K extends keyof Payload, Element> {
  /** Reads the payload value from the DOM element (called on each update). */
  elementToPayloadAdapter(element: Element): Payload[K] | undefined;
  /** Converts a payload value back to what the element should display. Optional for strings, numbers, and booleans. */
  payloadToElementAdapter?(value: Payload[K]): string | boolean;
  /** Starting value. */
  defaultValue?: Payload[K];
  /** Display-only formatter shown while the field is not focused. */
  formatter?(value: Payload[K]): string;
  /** Validation rules for this field. */
  validationsConfig?: ValidationsTemplateConfig;
}

export interface formControlI<Payload, K extends keyof Payload, Element> {
  readonly defaultValue: Payload[K] | undefined;
  readonly payloadValue: Payload[K] | undefined;
  readonly validationState: ValidationsState;
  readonly isTouched: boolean;
  readonly isFocused: boolean;
  readonly hasChanged: boolean;
  readonly elementAdapter: ChildrenFormElementI;

  /** Creates a fresh instance of this control subclass with the same config. */
  createInstance(): formControlI<Payload, K, Element>;
  /** Updates the control from the current DOM element state; returns a new control. */
  updateControl(element: Element): formControlI<Payload, K, Element>;
  focus(): formControlI<Payload, K, Element>;
  blur(): formControlI<Payload, K, Element>;
  click(): formControlI<Payload, K, Element>;
  patchValue(value: Payload[K] | undefined): formControlI<Payload, K, Element>;
  setValue(value: Payload[K] | undefined): formControlI<Payload, K, Element>;
  reset(): formControlI<Payload, K, Element>;
}
