import type { ValidatorInput } from "../validation/ValidatorInput";

export interface FocusOptions {
  preventScroll?: boolean;
}

/** Common readable properties shared by all form child elements. */
export interface ChildrenFormElementI {
  readonly name?: string;
  readonly value?: string;
  readonly disabled?: boolean;
  readonly required?: boolean;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly min?: number | string;
  readonly max?: number | string;
  readonly step?: number | string;
  readonly pattern?: string;
  focus?(options?: FocusOptions): void;
  blur?(): void;
  /** Reads the element once and returns a frozen snapshot. Controls derive all state from it, never from the live element. */
  toValidatorInput(): ValidatorInput;
}

/** Additional properties exposed only by an <input> element. */
export interface InputAdapterI extends ChildrenFormElementI {
  readonly type?: string;
  readonly checked?: boolean;
  readonly files?: readonly File[];
  readonly valueAsNumber?: number;
  readonly valueAsDate?: Date | null;
}

/** Additional properties exposed only by a <select> element. */
export interface SelectAdapterI extends ChildrenFormElementI {
  readonly selectedIndex?: number;
  readonly multiple?: boolean;
  readonly options?: readonly string[];
}

/** Additional properties exposed only by a <textarea> element. */
export interface TextareaAdapterI extends ChildrenFormElementI {}
