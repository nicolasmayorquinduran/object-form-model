import { FormControl } from "../FormControl.js";
import type { ElementKind } from "../../element/types.js";
import type { ControlValueFor, ElementStateFor } from "../../kind/types.js";
import type { ValidationContext } from "../../validation/types.js";
import { TextValidations } from "../../validation/sets/TextValidations.js";

/**
 * Control for `<textarea>`. Its `controlValue` is the snapshot's `value`.
 */
export class TextareaControl extends FormControl<ElementKind.Textarea> {
  get controlValue(): ControlValueFor<ElementKind.Textarea> {
    return this.held.snapshot.value;
  }

  setControlValue(value: ControlValueFor<ElementKind.Textarea>): this {
    return this.withHeld(this.held.with({ value }));
  }

  get validators() {
    return new TextValidations(this.rules);
  }

  protected get elementState(): ElementStateFor<ElementKind.Textarea> {
    return { value: this.held.snapshot.value, disabled: this.held.snapshot.disabled };
  }

  protected get attributeNames() {
    return ["required", "minLength", "maxLength"] as const;
  }

  protected override get elementAttributes() {
    return {};
  }

  protected get context(): ValidationContext {
    return { disabled: this.held.snapshot.disabled };
  }
}
