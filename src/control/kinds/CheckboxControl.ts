import { FormControl } from "../FormControl";
import type { ElementKind } from "../../element/types";
import type { ControlValueFor, ElementStateFor } from "../../kind/types";
import type { ValidationContext } from "../../validation/types";
import { BooleanValidations } from "../../validation/sets/BooleanValidations";

/**
 * Control for a single checkbox (a boolean toggle). Its `controlValue` is the
 * snapshot's `checked`.
 */
export class CheckboxControl extends FormControl<ElementKind.Checkbox> {
  get controlValue(): ControlValueFor<ElementKind.Checkbox> {
    return this.held.snapshot.checked;
  }

  setControlValue(value: ControlValueFor<ElementKind.Checkbox>): this {
    return this.withHeld(this.held.with({ checked: value }));
  }

  get validators() {
    return new BooleanValidations(this.rules);
  }

  protected get elementState(): ElementStateFor<ElementKind.Checkbox> {
    const { checked, value, disabled } = this.held.snapshot;
    return { checked, value, disabled };
  }

  protected get context(): ValidationContext {
    return { disabled: this.held.snapshot.disabled };
  }
}
