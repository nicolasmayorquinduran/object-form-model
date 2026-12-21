import { FormControl } from "../FormControl";
import type { ElementKind } from "../../element/types";
import type { ControlValueFor } from "../../kind/types";
import type { ValidationContext } from "../../validation/types";
import { TextValidations } from "../../validation/sets/TextValidations";

/**
 * Control for `<textarea>`. Its value is the snapshot's `value`.
 */
export class TextareaControl extends FormControl<ElementKind.Textarea> {
  get value(): ControlValueFor<ElementKind.Textarea> {
    return this.held.snapshot.value;
  }

  setValue(value: ControlValueFor<ElementKind.Textarea>): this {
    return this.withHeld(this.held.with({ value }));
  }

  get validators() {
    return new TextValidations(this.rules);
  }

  protected get context(): ValidationContext {
    return { disabled: this.held.snapshot.disabled };
  }
}
