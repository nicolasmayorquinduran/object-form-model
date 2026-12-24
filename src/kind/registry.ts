import { ElementKind } from "../element/types.js";
import type { FormControl } from "../control/FormControl.js";
import type { ControlInit, ControlState } from "../control/types.js";
import type {
  BooleanConfig,
  FilesConfig,
  HeldFor,
  KindConfigMap,
  NumberConfig,
  OptionsConfig,
  RulesFor,
  TagFor,
  TextConfig,
} from "./types.js";
import { EmailControl, TextControl, UrlControl } from "../control/kinds/TextControl.js";
import { TextareaControl } from "../control/kinds/TextareaControl.js";
import { NumberControl } from "../control/kinds/NumberControl.js";
import { TimeControl } from "../control/kinds/TimeControl.js";
import { ColorControl } from "../control/kinds/ColorControl.js";
import { CheckboxControl } from "../control/kinds/CheckboxControl.js";
import { FileControl } from "../control/kinds/FileControl.js";
import { SelectControl, SelectMultipleControl } from "../control/kinds/SelectControl.js";
import { RadioGroupControl } from "../control/kinds/RadioGroupControl.js";
import type { TextRules } from "../validation/sets/TextValidations.js";
import type { SpecificPatternRules } from "../validation/sets/SpecificPatternValidations.js";
import type { NumberRules } from "../validation/sets/NumberValidations.js";
import type { TimeRules } from "../validation/sets/TimeValidations.js";
import type { BooleanRules } from "../validation/sets/BooleanValidations.js";
import type { FileRules } from "../validation/sets/FileValidations.js";
import type { SingleOptionRules } from "../validation/sets/SingleOptionValidations.js";
import type { MultipleOptionRules } from "../validation/sets/MultipleOptionValidations.js";

/**
 * The single list of kinds: the tag its elements are read from, its control (which creates its
 * validation set), and the types of its rules and value. `types` is an empty object at runtime;
 * it only carries those two types. `KindConfigMap` and `TagFor` are derived from this list.
 */
export const kinds = {
  [ElementKind.Text]: { tag: "input", control: TextControl, types: {} as TextConfig<TextRules> },
  [ElementKind.Search]: { tag: "input", control: TextControl, types: {} as TextConfig<TextRules> },
  [ElementKind.Password]: { tag: "input", control: TextControl, types: {} as TextConfig<TextRules> },
  [ElementKind.Hidden]: { tag: "input", control: TextControl, types: {} as TextConfig<TextRules> },
  [ElementKind.Tel]: { tag: "input", control: TextControl, types: {} as TextConfig<TextRules> },
  [ElementKind.Email]: { tag: "input", control: EmailControl, types: {} as TextConfig<SpecificPatternRules> },
  [ElementKind.Url]: { tag: "input", control: UrlControl, types: {} as TextConfig<SpecificPatternRules> },
  [ElementKind.Textarea]: { tag: "textarea", control: TextareaControl, types: {} as TextConfig<TextRules> },
  [ElementKind.Number]: { tag: "input", control: NumberControl, types: {} as NumberConfig<NumberRules> },
  [ElementKind.Range]: { tag: "input", control: NumberControl, types: {} as NumberConfig<NumberRules> },
  [ElementKind.Date]: { tag: "input", control: TimeControl, types: {} as TextConfig<TimeRules> },
  [ElementKind.Time]: { tag: "input", control: TimeControl, types: {} as TextConfig<TimeRules> },
  [ElementKind.DatetimeLocal]: { tag: "input", control: TimeControl, types: {} as TextConfig<TimeRules> },
  [ElementKind.Month]: { tag: "input", control: TimeControl, types: {} as TextConfig<TimeRules> },
  [ElementKind.Week]: { tag: "input", control: TimeControl, types: {} as TextConfig<TimeRules> },
  [ElementKind.Color]: { tag: "input", control: ColorControl, types: {} as TextConfig<SpecificPatternRules> },
  [ElementKind.Checkbox]: { tag: "input", control: CheckboxControl, types: {} as BooleanConfig<BooleanRules> },
  [ElementKind.File]: { tag: "input", control: FileControl, types: {} as FilesConfig<FileRules> },
  [ElementKind.Select]: { tag: "select", control: SelectControl, types: {} as TextConfig<SingleOptionRules> },
  [ElementKind.SelectMultiple]: { tag: "select", control: SelectMultipleControl, types: {} as OptionsConfig<MultipleOptionRules> },
  [ElementKind.RadioGroup]: { tag: "input", control: RadioGroupControl, types: {} as TextConfig<SingleOptionRules> },
} as const;

export interface KindDefinition<Kind extends ElementKind> {
  /** Which framework adapter reads this kind's elements. */
  readonly tag: TagFor<Kind>;
  readonly types: KindConfigMap[Kind];
  readonly control: new (
    held: HeldFor<Kind>,
    rules: RulesFor<Kind>,
    init: ControlInit<Kind>,
    state?: Partial<ControlState<Kind>>,
  ) => FormControl<Kind>;
}

export type KindRegistry = { readonly [Kind in ElementKind]: KindDefinition<Kind> };

/**
 * `kinds`, checked: this line fails to compile when a kind is missing or its control does not fit
 * its types. The check is separate because `satisfies` on `kinds` itself would be circular.
 */
export const kindRegistry: KindRegistry = kinds;
