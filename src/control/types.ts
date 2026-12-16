import type { ElementKind } from "../element/types";
import type { ValidationResultEnum } from "../validation/types";
import type { ValidatorInput } from "../validation/ValidatorInput";
import type { ValidationsConstructor } from "../validation/ValidationsTemplate";
import type { ControlValueFor, HeldFor, RulesFor, ValidationRulesFor } from "../kind/types";

/**
 * A custom validator as the control receives it. The control knows nothing about `Payload`:
 * the form wraps the typed `CustomValidator` into this shape.
 */
export interface ControlValidator {
  readonly name: string;
  readonly dependsOn: readonly string[];
  validate(input: ValidatorInput, dependencies: Readonly<Record<string, unknown>>): ValidationResultEnum;
  readonly message?: string;
}

/** Everything a control needs that never changes between its copies. Built by the form. */
export interface ControlInit<Kind extends ElementKind> {
  readonly kind: Kind;
  /** The payload key, used as the element's `name`. */
  readonly name: string;
  readonly rules: RulesFor<Kind>;
  readonly validations: ValidationsConstructor<ValidationRulesFor<Kind>>;
  readonly validators: readonly ControlValidator[];
  /** When false, an element that arrives disabled is a wiring error and `update` throws. */
  readonly canDisable: boolean;
}

/** Everything that changes between copies of a control. */
export interface ControlState<Kind extends ElementKind> {
  readonly held: HeldFor<Kind>;
  /** Set by `patchValue`; otherwise by the first `update`. */
  readonly initialValue: ControlValueFor<Kind> | undefined;
  readonly isTouched: boolean;
  readonly isFocused: boolean;
  /** Current values of the fields this control's validators depend on. */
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
