import { FormControl } from "../FormControl";
import type { ValidatorInput } from "../../validation/ValidatorInput";
import type { HeldFor, RulesFor, ValidationRulesFor } from "../../kind/types";

/**
 * Control for `<input type="color">`. `valueAsText` is the snapshot's value.
 */
export class ColorControl extends FormControl<"input:color"> {
  protected toValidatorInput(_held: HeldFor<"input:color">): ValidatorInput {
    throw new Error("Not implemented");
  }

  protected normalizeRules(_rules: RulesFor<"input:color">): ValidationRulesFor<"input:color"> {
    throw new Error("Not implemented");
  }
}
