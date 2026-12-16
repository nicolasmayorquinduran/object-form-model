import { FormControl } from "../FormControl";
import type { NumberKind } from "../../element/types";
import type { ValidatorInput } from "../../validation/ValidatorInput";
import type { HeldFor, RulesFor, ValidationRulesFor } from "../../kind/types";

/**
 * Control for number and range. Derives `valueAsNumber` from `value` (NaN when empty or unparseable) and keeps `badInput`.
 */
export class NumberControl<K extends NumberKind> extends FormControl<K> {
  protected toValidatorInput(_held: HeldFor<K>): ValidatorInput {
    throw new Error("Not implemented");
  }

  protected normalizeRules(_rules: RulesFor<K>): ValidationRulesFor<K> {
    throw new Error("Not implemented");
  }
}
