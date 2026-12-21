import type { ElementKind } from "../element/types";
import type { ValidationResultEnum } from "../validation/types";
import type { ControlValueFor } from "../kind/types";

/**
 * A custom rule as the control receives it. The control knows nothing about `Payload`:
 * the form wraps the typed `CustomRule` into this shape.
 */
export interface ControlCustomRule<Kind extends ElementKind> {
  readonly name: string;
  validate(value: ControlValueFor<Kind>, dependencies: Readonly<Record<string, unknown>>): ValidationResultEnum;
  readonly message?: string;
}

/** Everything a control needs that never changes between its copies. Built by the form. */
export interface ControlInit<Kind extends ElementKind> {
  readonly kind: Kind;
  /** The payload key, used as the element's `name`. */
  readonly name: string;
  readonly customRules: readonly ControlCustomRule<Kind>[];
  /** When false, an element that arrives disabled is a wiring error and `update` throws. */
  readonly canDisable: boolean;
}

/** Everything that changes between copies of a control. */
export interface ControlState<Kind extends ElementKind> {
  /** Set by `patchValue`; otherwise the value of the element the control was created with. */
  readonly initialValue: ControlValueFor<Kind> | undefined;
  readonly isTouched: boolean;
  readonly isFocused: boolean;
  /** Payload values of every other field, for the custom rules. */
  readonly dependencies: Readonly<Record<string, unknown>>;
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
