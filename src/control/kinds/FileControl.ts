import { FormControl } from "../FormControl";
import type { ElementKind } from "../../element/types";
import type { ControlValueFor } from "../../kind/types";
import type { ValidationContext } from "../../validation/types";
import { FileValidations } from "../../validation/sets/FileValidations";

/**
 * Control for `<input type="file">`. Its value is the snapshot's `files`. `setValue(files)` is allowed even though a browser cannot
 * show those files in the input; how to handle that is up to the framework.
 */
export class FileControl extends FormControl<ElementKind.File> {
  get value(): ControlValueFor<ElementKind.File> {
    return this.held.snapshot.files;
  }

  setValue(value: ControlValueFor<ElementKind.File>): this {
    return this.withHeld(this.held.with({ files: value }));
  }

  get validators() {
    return new FileValidations(this.rules);
  }

  protected get context(): ValidationContext {
    return { disabled: this.held.snapshot.disabled };
  }
}
