import { FormControl } from "../FormControl";
import type { ElementKind, TextInputKind } from "../../element/types";
import type { ControlValueFor, HeldFor, RulesFor, ValidatedValueFor } from "../../kind/types";
import type { ValidationContext } from "../../validation/types";
import type { ValidationsTemplate } from "../../validation/ValidationsTemplate";
import { TextValidations } from "../../validation/sets/TextValidations";
import { EmailValidations, UrlValidations } from "../../validation/sets/SpecificPatternValidations";

/**
 * Control for text, search, password, hidden, email, url and tel. Its value is the snapshot's `value`.
 */
abstract class TextLikeControl<K extends TextInputKind> extends FormControl<K> {
  get value(): ControlValueFor<K> {
    return this.held.snapshot.value;
  }

  setValue(value: ControlValueFor<K>): this {
    return this.withHeld(this.held.with({ value }) as HeldFor<K>);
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
