import type { ValidationsTemplateConfig } from "../validation/ValidationsTemplate";
import type { ValidationsState } from "../validation/types";
import type { ValidatorInput } from "../validation/ValidatorInput";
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

/** Immutable snapshot a control derives all of its state from. Never references a live element. */
export interface FormControlState {
  readonly input: ValidatorInput;
  readonly isTouched: boolean;
  readonly isFocused: boolean;
}

export interface formControlI<Payload, K extends keyof Payload, Element> {
  readonly defaultValue: Payload[K] | undefined;
  readonly payloadValue: Payload[K] | undefined;
  /** Snapshot of the element taken at the last update; what validation runs against. */
  readonly input: ValidatorInput;
  readonly validationState: ValidationsState;
  readonly isTouched: boolean;
  readonly isFocused: boolean;
  readonly hasChanged: boolean;
  /** Handle to the bound element for imperative actions (focus, blur). Undefined until an element is bound. */
  readonly elementAdapter: ChildrenFormElementI | undefined;

  /** Snapshots the element through its adapter; returns a new control, or this one if nothing changed. */
  updateControl(element: Element): formControlI<Payload, K, Element>;
  focus(): formControlI<Payload, K, Element>;
  blur(): formControlI<Payload, K, Element>;
  click(): formControlI<Payload, K, Element>;
  patchValue(value: Payload[K] | undefined): formControlI<Payload, K, Element>;
  setValue(value: Payload[K] | undefined): formControlI<Payload, K, Element>;
  reset(): formControlI<Payload, K, Element>;
}
