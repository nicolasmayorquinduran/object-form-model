import { FormControl } from "../FormControl";
import type { GroupKind } from "../../element/types";
import type { ValidatorInput } from "../../validation/ValidatorInput";
import type { AdapterFor, HeldFor, RulesFor, ValidationRulesFor } from "../../kind/types";

/**
 * A field made of several `<input>` elements that share a `name`. Holds one adapter per option,
 * matched by its `value`, and the framework adds and removes options through `update` and
 * `removeElement`. `selected` holds the checked values; `available` holds the values of enabled
 * options. The group is disabled when every option is.
 */
export abstract class GroupControl<K extends GroupKind> extends FormControl<K> {
  protected toValidatorInput(_held: HeldFor<K>): ValidatorInput {
    throw new Error("Not implemented");
  }

  protected normalizeRules(_rules: RulesFor<K>): ValidationRulesFor<K> {
    throw new Error("Not implemented");
  }
}

/** Only one option can be checked: when an adapter arrives checked, every other option becomes unchecked. */
export class RadioGroupControl extends GroupControl<"group:radio"> {
  override update(_adapter: AdapterFor<"group:radio">): this {
    throw new Error("Not implemented");
  }
}

/** Each checkbox reports its own changes, so no option is changed implicitly. */
export class CheckboxGroupControl extends GroupControl<"group:checkbox"> {}
