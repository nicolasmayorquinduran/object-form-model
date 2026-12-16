import { FormControl } from "../FormControl";
import type { ValidatorInput } from "../../validation/ValidatorInput";
import type { HeldFor, RulesFor, ValidationRulesFor } from "../../kind/types";

/**
 * Control for `<input type="file">`. Reads `files`. `setValue({ files })` is allowed even though a browser cannot
 * show those files in the input; how to handle that is up to the framework.
 */
export class FileControl extends FormControl<"input:file"> {
  protected toValidatorInput(_held: HeldFor<"input:file">): ValidatorInput {
    throw new Error("Not implemented");
  }

  protected normalizeRules(_rules: RulesFor<"input:file">): ValidationRulesFor<"input:file"> {
    throw new Error("Not implemented");
  }
}
