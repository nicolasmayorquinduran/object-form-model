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
