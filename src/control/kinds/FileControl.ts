import { FormControl } from "../FormControl.js";
import type { ElementKind } from "../../element/types.js";
import type { ControlValueFor, ElementStateFor } from "../../kind/types.js";
import type { ValidationContext } from "../../validation/types.js";
import { FileValidations } from "../../validation/sets/FileValidations.js";

/**
 * Control for `<input type="file">`. Its `controlValue` is the snapshot's `files`. `setControlValue(files)` is allowed even though a browser cannot
 * show those files in the input; how to handle that is up to the framework.
 */
export class FileControl extends FormControl<ElementKind.File> {
  get controlValue(): ControlValueFor<ElementKind.File> {
    return this.held.snapshot.files;
  }

  setControlValue(value: ControlValueFor<ElementKind.File>): this {
    return this.withHeld(this.held.with({ files: value }));
  }

  get validators() {
    return new FileValidations(this.rules);
  }

  protected get elementState(): ElementStateFor<ElementKind.File> {
    return { files: this.held.snapshot.files, disabled: this.held.snapshot.disabled };
  }

  protected get attributeNames() {
    return ["required", "accept"] as const;
  }

  protected get context(): ValidationContext {
    return { disabled: this.held.snapshot.disabled };
  }
}
