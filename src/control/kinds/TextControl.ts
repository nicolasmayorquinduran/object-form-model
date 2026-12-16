import { FormControl } from "../FormControl";
import type { TextInputKind } from "../../element/types";
import type { ValidatorInput } from "../../validation/ValidatorInput";
import type { HeldFor, RulesFor, ValidationRulesFor } from "../../kind/types";

/**
 * Control for text, search, password, hidden, email, url and tel. `valueAsText` is the snapshot's value.
 */
export class TextControl<K extends TextInputKind> extends FormControl<K> {
  protected toValidatorInput(_held: HeldFor<K>): ValidatorInput {
    throw new Error("Not implemented");
  }

  protected normalizeRules(_rules: RulesFor<K>): ValidationRulesFor<K> {
    throw new Error("Not implemented");
  }
}
