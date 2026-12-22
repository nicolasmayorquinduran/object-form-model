import { FormControl } from "../FormControl";
import type { ElementKind } from "../../element/types";
import type { ControlValueFor, ElementStateFor } from "../../kind/types";
import type { ValidationContext } from "../../validation/types";
import { ColorValidations } from "../../validation/sets/SpecificPatternValidations";

/**
 * Control for `<input type="color">`. Its `controlValue` is the snapshot's `value`.
 */
export class ColorControl extends FormControl<ElementKind.Color> {
  get controlValue(): ControlValueFor<ElementKind.Color> {
    return this.held.snapshot.value;
  }

  setControlValue(value: ControlValueFor<ElementKind.Color>): this {
    return this.withHeld(this.held.with({ value }));
  }

  get validators() {
    return new ColorValidations(this.rules);
  }

  protected get elementState(): ElementStateFor<ElementKind.Color> {
    return { value: this.held.snapshot.value, disabled: this.held.snapshot.disabled };
  }

  protected get context(): ValidationContext {
    return { disabled: this.held.snapshot.disabled };
  }
}
