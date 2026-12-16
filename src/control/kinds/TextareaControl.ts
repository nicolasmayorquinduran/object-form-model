import { FormControl } from "../FormControl";
import type { ValidatorInput } from "../../validation/ValidatorInput";
import type { HeldFor, RulesFor, ValidationRulesFor } from "../../kind/types";

/**
 * Control for `<textarea>`. `valueAsText` is the snapshot's value.
 */
export class TextareaControl extends FormControl<"textarea"> {
  protected toValidatorInput(_held: HeldFor<"textarea">): ValidatorInput {
    throw new Error("Not implemented");
  }

  protected normalizeRules(_rules: RulesFor<"textarea">): ValidationRulesFor<"textarea"> {
    throw new Error("Not implemented");
  }
}
