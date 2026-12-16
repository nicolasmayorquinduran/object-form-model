import type { ElementKind, TagFor } from "../element/types";
import type { FormControl } from "../control/FormControl";
import type { ControlInit, ControlState } from "../control/types";
import type { ValidationsConstructor } from "../validation/ValidationsTemplate";
import type { ValidationRulesFor } from "./types";
import { TextControl } from "../control/kinds/TextControl";
import { TextareaControl } from "../control/kinds/TextareaControl";
import { NumberControl } from "../control/kinds/NumberControl";
import { TimeControl } from "../control/kinds/TimeControl";
import { ColorControl } from "../control/kinds/ColorControl";
import { CheckboxControl } from "../control/kinds/CheckboxControl";
import { FileControl } from "../control/kinds/FileControl";
import { SelectControl } from "../control/kinds/SelectControl";
import { CheckboxGroupControl, RadioGroupControl } from "../control/kinds/GroupControl";
import { TextValidations } from "../validation/sets/TextValidations";
import { EmailValidations, UrlValidations } from "../validation/sets/SpecificPatternValidations";
import { NumberValidations } from "../validation/sets/NumberValidations";
import { TimeValidations } from "../validation/sets/TimeValidations";
import { ColorValidations } from "../validation/sets/ColorValidations";
import { BooleanValidations } from "../validation/sets/BooleanValidations";
import { FileValidations } from "../validation/sets/FileValidations";
import { SingleOptionValidations } from "../validation/sets/SingleOptionValidations";
import { MultipleOptionValidations } from "../validation/sets/MultipleOptionValidations";

export interface KindDefinition<Kind extends ElementKind> {
  /** Which framework adapter reads this kind's elements. */
  readonly tag: TagFor<Kind>;
  readonly control: new (init: ControlInit<Kind>, state?: ControlState<Kind>) => FormControl<Kind>;
  readonly validations: ValidationsConstructor<ValidationRulesFor<Kind>>;
}

export type KindRegistry = { readonly [Kind in ElementKind]: KindDefinition<Kind> };

/**
 * Closed map from each kind to its tag, control and validation set. It does not depend on any
 * framework, so it lives in the core. The `KindRegistry` type makes it exhaustive and keeps each
 * entry consistent with `KindRulesMap`.
 */
export const kindRegistry: KindRegistry = {
  "input:text": { tag: "input", control: TextControl, validations: TextValidations },
  "input:search": { tag: "input", control: TextControl, validations: TextValidations },
  "input:password": { tag: "input", control: TextControl, validations: TextValidations },
  "input:hidden": { tag: "input", control: TextControl, validations: TextValidations },
  "input:tel": { tag: "input", control: TextControl, validations: TextValidations },
  "input:email": { tag: "input", control: TextControl, validations: EmailValidations },
  "input:url": { tag: "input", control: TextControl, validations: UrlValidations },
  textarea: { tag: "textarea", control: TextareaControl, validations: TextValidations },
  "input:number": { tag: "input", control: NumberControl, validations: NumberValidations },
  "input:range": { tag: "input", control: NumberControl, validations: NumberValidations },
  "input:date": { tag: "input", control: TimeControl, validations: TimeValidations },
  "input:time": { tag: "input", control: TimeControl, validations: TimeValidations },
  "input:datetime-local": { tag: "input", control: TimeControl, validations: TimeValidations },
  "input:month": { tag: "input", control: TimeControl, validations: TimeValidations },
  "input:week": { tag: "input", control: TimeControl, validations: TimeValidations },
  "input:color": { tag: "input", control: ColorControl, validations: ColorValidations },
  "input:checkbox": { tag: "input", control: CheckboxControl, validations: BooleanValidations },
  "input:file": { tag: "input", control: FileControl, validations: FileValidations },
  select: { tag: "select", control: SelectControl, validations: SingleOptionValidations },
  "select:multiple": { tag: "select", control: SelectControl, validations: MultipleOptionValidations },
  "group:radio": { tag: "input", control: RadioGroupControl, validations: SingleOptionValidations },
  "group:checkbox": { tag: "input", control: CheckboxGroupControl, validations: MultipleOptionValidations },
};
