import { FormControl } from "../FormControl.js";
import type { ElementKind, TextInputKind } from "../../element/types.js";
import type { ControlValueFor, ElementStateFor, HeldFor, RulesFor, ValidatedValueFor } from "../../kind/types.js";
import type { ValidationContext } from "../../validation/types.js";
import type { ValidationsTemplate } from "../../validation/ValidationsTemplate.js";
import { TextValidations } from "../../validation/sets/TextValidations.js";
import { EmailValidations, UrlValidations } from "../../validation/sets/SpecificPatternValidations.js";

/**
 * Control for text, search, password, hidden, email, url and tel. Its `controlValue` is the snapshot's `value`.
 */
abstract class TextLikeControl<K extends TextInputKind> extends FormControl<K> {
  get controlValue(): ControlValueFor<K> {
    return this.held.snapshot.value;
  }

  setControlValue(value: ControlValueFor<K>): this {
    return this.withHeld(this.held.with({ value }) as HeldFor<K>);
  }

  protected get elementState(): ElementStateFor<K> {
    return { value: this.held.snapshot.value, disabled: this.held.snapshot.disabled } as ElementStateFor<K>;
  }

  protected get attributeNames() {
    return ["required", "minLength", "maxLength", "pattern"] as const;
  }

  protected get context(): ValidationContext {
    return { disabled: this.held.snapshot.disabled };
  }
}

export class TextControl<K extends Exclude<TextInputKind, ElementKind.Email | ElementKind.Url>> extends TextLikeControl<K> {
  // The cast is needed because `K` is generic here: TypeScript can't look it up in `KindConfigMap`.
  get validators(): ValidationsTemplate<RulesFor<K>, ValidatedValueFor<K>> {
    return new TextValidations(this.rules) as unknown as ValidationsTemplate<RulesFor<K>, ValidatedValueFor<K>>;
  }
}

export class EmailControl extends TextLikeControl<ElementKind.Email> {
  get validators() {
    return new EmailValidations(this.rules);
  }
}

export class UrlControl extends TextLikeControl<ElementKind.Url> {
  get validators() {
    return new UrlValidations(this.rules);
  }
}
