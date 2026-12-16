import { FormControl } from "../FormControl";
import type { SelectKind } from "../../element/types";
import type { ValidatorInput } from "../../validation/ValidatorInput";
import type { HeldFor, RulesFor, ValidationRulesFor } from "../../kind/types";

/**
 * Control for single and multiple `<select>`. `selected` comes from the selected options (a selected placeholder
 * with `value=""` counts as nothing selected); `available` lists the enabled options.
 */
export class SelectControl<K extends SelectKind> extends FormControl<K> {
  protected toValidatorInput(_held: HeldFor<K>): ValidatorInput {
    throw new Error("Not implemented");
  }

  protected normalizeRules(_rules: RulesFor<K>): ValidationRulesFor<K> {
    throw new Error("Not implemented");
  }
}
