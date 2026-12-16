import type { FocusOptions, InputAdapterI, SelectAdapterI, TextareaAdapterI } from "./interfaces";
import type { ValidatorInput } from "../validation/ValidatorInput";

/** Abstract factory for <input> element adapters. Framework adapters subclass this. */
export abstract class InputElementAdapterFactory<Element> implements InputAdapterI {
  constructor(protected readonly element?: Element) {}

  abstract readonly name?: string;
  abstract readonly value?: string;
  abstract readonly disabled?: boolean;
  abstract readonly required?: boolean;
  abstract readonly type?: string;
  abstract readonly checked?: boolean;
  abstract readonly files?: readonly File[];
  abstract readonly valueAsNumber?: number;
  abstract readonly valueAsDate?: Date | null;
  abstract readonly minLength?: number;
  abstract readonly maxLength?: number;
  abstract readonly min?: number | string;
  abstract readonly max?: number | string;
  abstract readonly step?: number | string;
  abstract readonly pattern?: string;
  abstract focus?(options?: FocusOptions): void;
  abstract blur?(): void;

  toValidatorInput(): ValidatorInput {
    throw new Error("Not implemented");
  }
}

/** Abstract factory for <select> element adapters. Framework adapters subclass this. */
export abstract class SelectElementAdapterFactory<Element> implements SelectAdapterI {
  constructor(protected readonly element?: Element) {}

  abstract readonly name?: string;
  abstract readonly value?: string;
  abstract readonly disabled?: boolean;
  abstract readonly required?: boolean;
  abstract readonly selectedIndex?: number;
  abstract readonly multiple?: boolean;
  abstract readonly options?: readonly string[];
  abstract readonly minLength?: number;
  abstract readonly maxLength?: number;
  abstract readonly min?: number | string;
  abstract readonly max?: number | string;
  abstract readonly step?: number | string;
  abstract readonly pattern?: string;
  abstract focus?(options?: FocusOptions): void;
  abstract blur?(): void;

  toValidatorInput(): ValidatorInput {
    throw new Error("Not implemented");
  }
}

/** Abstract factory for <textarea> element adapters. Framework adapters subclass this. */
export abstract class TextareaElementAdapterFactory<Element> implements TextareaAdapterI {
  constructor(protected readonly element?: Element) {}

  abstract readonly name?: string;
  abstract readonly value?: string;
  abstract readonly disabled?: boolean;
  abstract readonly required?: boolean;
  abstract readonly minLength?: number;
  abstract readonly maxLength?: number;
  abstract focus?(options?: FocusOptions): void;
  abstract blur?(): void;

  toValidatorInput(): ValidatorInput {
    throw new Error("Not implemented");
  }
}
