import type { ElementKind, ItemKind } from "../element/types.js";
import type { ItemKey, ValidationResultEnum } from "../validation/types.js";
import type { MultipleOptionRules } from "../validation/sets/MultipleOptionValidations.js";
import type { ControlData, ControlValueFor, RulesFor } from "../kind/types.js";

/**
 * A custom rule about the field's own data. It runs even when the field is empty, and it is
 * `NotApplicable` when the field is disabled. A rule that depends on another field is set by a
 * subscription, with `setCustomRule`.
 */
export interface CustomRule<Kind extends ElementKind> {
  /** Key of its entry in the control's `customErrors`. */
  readonly name: string;
  validate(data: ControlData<Kind>): ValidationResultEnum;
  readonly message?: string;
}

/** What a control is created with, besides its rules. Built by the form. Only `setCustomRule` changes `customRules`. */
export interface ControlInit<Kind extends ElementKind> {
  readonly kind: Kind;
  /** The payload key, used as the element's `name`. */
  readonly name: string;
  readonly customRules?: readonly CustomRule<Kind>[];
}

/** Everything that changes between copies of a control. */
export interface ControlState<Kind extends ElementKind> {
  /** Set by `patchControlValue` or `setInitialControlValue`; otherwise the value of the element the control was created with. */
  readonly initialControlValue: ControlValueFor<Kind> | undefined;
  /** The current value of a select or a radio group, when none of its options has it. */
  readonly missingValue: ControlValueFor<Kind> | undefined;
  readonly isTouched: boolean;
  readonly isFocused: boolean;
}

/** The rules and identity of a field as plain data, for framework hooks to put on their elements. */
export interface ControlAttributes {
  readonly name: string;
  readonly type?: string;
  readonly multiple?: boolean;
  readonly required?: boolean;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly min?: number | string;
  readonly max?: number | string;
  readonly step?: number;
  readonly pattern?: string;
  readonly accept?: string;
}

/**
 * One item of an array field. `controlValue` is the one a single field of that kind holds: a `boolean` for
 * a checkbox, a `string` for an email, `readonly File[]` for a file input.
 */
export interface ArrayItem<Kind extends ItemKind> {
  /** Identifies the item for as long as it exists. Never its position, which changes when an item is removed. */
  readonly key: ItemKey;
  readonly controlValue: ControlValueFor<Kind>;
}

/** What the custom rules and `toPayload` of an array field receive. */
export interface ArrayControlData<Kind extends ItemKind> {
  readonly controlValue: readonly ArrayItem<Kind>[];
  /** The same items, each with its element's own properties too. */
  readonly items: readonly (ControlData<Kind> & { readonly key: ItemKey })[];
  readonly disabled: boolean;
}

/** Rules about the list itself. They count the items that are not empty, disabled ones included. */
export type ArrayRules = Omit<MultipleOptionRules, "type">;

/** A custom rule about the whole list of an array field. */
export interface ArrayCustomRule<Kind extends ItemKind> {
  readonly name: string;
  validate(data: ArrayControlData<Kind>): ValidationResultEnum;
  readonly message?: string;
}

/** What an array control is created with. Built by the form. Only the rules change, with their setters. */
export interface ArrayControlInit<Kind extends ItemKind> {
  readonly kind: Kind;
  readonly name: string;
  /** The rules of each item. */
  readonly rules: RulesFor<Kind>;
  /** The rules of the list. */
  readonly arrayRules: ArrayRules;
  readonly customRules?: readonly ArrayCustomRule<Kind>[];
}
