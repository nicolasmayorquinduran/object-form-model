import { FormControl } from "../FormControl";
import type { ValidatorInput } from "../../validation/ValidatorInput";
import type { HeldFor, RulesFor, ValidationRulesFor } from "../../kind/types";

/**
 * Control for A single checkbox (a boolean toggle). Reads `checked`.
 */
export class CheckboxControl extends FormControl<"input:checkbox"> {
  protected toValidatorInput(_held: HeldFor<"input:checkbox">): ValidatorInput {
    throw new Error("Not implemented");
  }

  protected normalizeRules(_rules: RulesFor<"input:checkbox">): ValidationRulesFor<"input:checkbox"> {
    throw new Error("Not implemented");
  }
}
