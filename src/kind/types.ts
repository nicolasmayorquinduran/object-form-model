import type { ElementKind, GroupKind } from "../element/types";
import type { SnapshotForTag } from "../element/snapshots";
import type { ElementAdapter } from "../element/adapter";
import type { MultipleOptionValue } from "../validation/sets/MultipleOptionValidations";
import type { kinds } from "./registry";

/**
 * What one kind accepts in a field config (`rules`) and the plain value its control holds
 * (`value`): what `setValue`/`patchValue` take and what `value`/`initialValue` return.
 */
export interface KindConfig<Rules, Value> {
  readonly rules: Rules;
  readonly value: Value;
}

export type TextConfig<Rules> = KindConfig<Rules, string>;
export type NumberConfig<Rules> = KindConfig<Rules, number>;
export type BooleanConfig<Rules> = KindConfig<Rules, boolean>;
export type FilesConfig<Rules> = KindConfig<Rules, readonly File[]>;
export type OptionsConfig<Rules> = KindConfig<Rules, readonly string[]>;

/**
 * Rules and value of each kind, derived from `kinds`. A rule that does not apply to a kind is a
 * compile error. Time kinds keep the input's own string format ("2026-05-04", "08:30").
 */
export type KindConfigMap = { readonly [Kind in ElementKind]: (typeof kinds)[Kind]["types"] };

/** The HTML tag a kind's elements are read from. Groups are read one `<input>` at a time. */
export type TagFor<Kind extends ElementKind> = (typeof kinds)[Kind]["tag"];

/** Rules as written in a field config. */
export type RulesFor<Kind extends ElementKind> = KindConfigMap[Kind]["rules"];

export type RuleKeyFor<Kind extends ElementKind> = keyof RulesFor<Kind> & string;

/** What `setValue`/`patchValue` accept and `value`/`initialValue` hold. */
export type ControlValueFor<Kind extends ElementKind> = KindConfigMap[Kind]["value"];

/** What the kind's validation set receives: the control's value, except for a multiple select. */
export type ValidatedValueFor<Kind extends ElementKind> = Kind extends ElementKind.SelectMultiple
  ? MultipleOptionValue
  : ControlValueFor<Kind>;

export type SnapshotFor<Kind extends ElementKind> = SnapshotForTag[TagFor<Kind>];

/** The adapter one element of this kind produces. */
export type AdapterFor<Kind extends ElementKind> = ElementAdapter<SnapshotFor<Kind>>;

/** What a control holds: one adapter, or one per option for groups. */
export type HeldFor<Kind extends ElementKind> = Kind extends GroupKind
  ? readonly AdapterFor<Kind>[]
  : AdapterFor<Kind>;
