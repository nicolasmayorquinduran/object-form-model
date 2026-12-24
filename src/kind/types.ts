import type { CheckedKind, ElementKind, FilesKind, NumberKind, OptionsKind, TimeKind } from "../element/types.js";
import type { InputSnapshot, SelectSnapshot, SnapshotForTag } from "../element/snapshots.js";
import type { ElementAdapter } from "../element/adapter.js";
import type { MultipleOptionValue } from "../validation/sets/MultipleOptionValidations.js";
import type { kinds } from "./registry.js";

/**
 * What one kind accepts in a field config (`rules`) and the plain value its control holds
 * (`value`): what `setControlValue`/`patchControlValue` take and what `controlValue`/`initialControlValue` return.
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

/** What `setControlValue`/`patchControlValue` accept and `controlValue`/`initialControlValue` hold. */
export type ControlValueFor<Kind extends ElementKind> = KindConfigMap[Kind]["value"];

interface DisabledState {
  readonly disabled: boolean;
}

/**
 * The element's own properties that make sense for a kind, with the browser's names. `value` is always the
 * element's: the text of a number input, or what a checkbox would send in a native form (`"on"` by default).
 */
export type ElementStateFor<Kind extends ElementKind> = DisabledState &
  (Kind extends CheckedKind
    ? Pick<InputSnapshot, "checked" | "value">
    : Kind extends FilesKind
      ? Pick<InputSnapshot, "files">
      : Kind extends ElementKind.SelectMultiple
        ? Pick<SelectSnapshot, "options">
        : Kind extends OptionsKind
          ? Pick<SelectSnapshot, "options"> & { readonly value: string }
          : Kind extends NumberKind | TimeKind
            ? Pick<InputSnapshot, "value" | "badInput">
            : Pick<InputSnapshot, "value">);

/** What custom rules and `toPayload` receive: the element's own properties, plus the value the control builds. */
export type ControlData<Kind extends ElementKind> = ElementStateFor<Kind> & {
  readonly controlValue: ControlValueFor<Kind>;
};

/** What the kind's validation set receives: the control's value, except for a multiple select. */
export type ValidatedValueFor<Kind extends ElementKind> = Kind extends ElementKind.SelectMultiple
  ? MultipleOptionValue
  : ControlValueFor<Kind>;

export type SnapshotFor<Kind extends ElementKind> = SnapshotForTag[TagFor<Kind>];

/** The adapter one element of this kind produces. */
export type AdapterFor<Kind extends ElementKind> = ElementAdapter<SnapshotFor<Kind>>;

/** What a control holds: one adapter, or one per option for groups. */
export type HeldFor<Kind extends ElementKind> = Kind extends ElementKind.RadioGroup
  ? readonly AdapterFor<Kind>[]
  : AdapterFor<Kind>;
