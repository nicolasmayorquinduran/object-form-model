import type {
  CheckedKind,
  ElementKind,
  FilesKind,
  GroupKind,
  TagFor,
  TimeKind,
  ValueKind,
} from "../element/types";
import type { SnapshotForTag } from "../element/snapshots";
import type { ElementAdapter } from "../element/adapter";
import type { TextRules } from "../validation/sets/TextValidations";
import type { SpecificPatternRules } from "../validation/sets/SpecificPatternValidations";
import type { NumberRules } from "../validation/sets/NumberValidations";
import type { TimeRules, TimeRulesConfig } from "../validation/sets/TimeValidations";
import type { BooleanRules } from "../validation/sets/BooleanValidations";
import type { FileRules } from "../validation/sets/FileValidations";
import type { ColorRules } from "../validation/sets/ColorValidations";
import type { SingleOptionRules } from "../validation/sets/SingleOptionValidations";
import type { MultipleOptionRules } from "../validation/sets/MultipleOptionValidations";

/**
 * Rules a field config accepts for each kind. Each entry is the rules type of the kind's
 * validation set (as configured, before normalization), so a rule that does not apply to a kind
 * is a compile error. `kindRegistry` is type-checked against this map.
 */
export interface KindRulesMap {
  readonly "input:text": TextRules;
  readonly "input:search": TextRules;
  readonly "input:password": TextRules;
  readonly "input:hidden": TextRules;
  readonly "input:tel": TextRules;
  readonly "input:email": SpecificPatternRules;
  readonly "input:url": SpecificPatternRules;
  readonly textarea: TextRules;
  readonly "input:number": NumberRules;
  readonly "input:range": NumberRules;
  readonly "input:date": TimeRulesConfig;
  readonly "input:time": TimeRulesConfig;
  readonly "input:datetime-local": TimeRulesConfig;
  readonly "input:month": TimeRulesConfig;
  readonly "input:week": TimeRulesConfig;
  readonly "input:color": ColorRules;
  readonly "input:checkbox": BooleanRules;
  readonly "input:file": FileRules;
  readonly select: SingleOptionRules;
  readonly "select:multiple": MultipleOptionRules;
  readonly "group:radio": SingleOptionRules;
  readonly "group:checkbox": MultipleOptionRules;
}

/** Rules as written in a field config. */
export type RulesFor<Kind extends ElementKind> = KindRulesMap[Kind];

/** Rules after the control normalizes them: what the validation set receives. Only time kinds differ. */
export type ValidationRulesFor<Kind extends ElementKind> = Kind extends TimeKind ? TimeRules : KindRulesMap[Kind];

export type RuleKeyFor<Kind extends ElementKind> = keyof ValidationRulesFor<Kind> & string;

export type SnapshotFor<Kind extends ElementKind> = SnapshotForTag[TagFor<Kind>];

/** The adapter one element of this kind produces. */
export type AdapterFor<Kind extends ElementKind> = ElementAdapter<SnapshotFor<Kind>>;

/** What a control holds: one adapter, or one per option for groups. */
export type HeldFor<Kind extends ElementKind> = Kind extends GroupKind
  ? readonly AdapterFor<Kind>[]
  : AdapterFor<Kind>;

export interface ValueControlValue {
  readonly value: string;
}
export interface CheckedControlValue {
  readonly checked: boolean;
}
export interface FilesControlValue {
  readonly files: readonly File[];
}
export interface OptionsControlValue {
  readonly selected: readonly string[];
}

/** What `setValue`/`patchValue` accept and `initialValue` holds, by value family. */
export type ControlValueFor<Kind extends ElementKind> = Kind extends ValueKind
  ? ValueControlValue
  : Kind extends CheckedKind
    ? CheckedControlValue
    : Kind extends FilesKind
      ? FilesControlValue
      : OptionsControlValue;
