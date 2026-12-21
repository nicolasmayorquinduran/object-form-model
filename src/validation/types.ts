/**
 * Outcome of a rule, a field or a form. Results combine with the precedence
 * `Invalid > Valid > NotApplicable > Undefined`, at every level.
 */
export enum ValidationResultEnum {
  /** Evaluated and passed. */
  Valid = "Valid",
  /** Evaluated and failed. */
  Invalid = "Invalid",
  /** Does not apply now: the field is disabled, or it is empty and the rule is not `required`. */
  NotApplicable = "NotApplicable",
  /** Nothing was configured to evaluate. */
  Undefined = "Undefined",
}

/** Error kinds, named after the browser's `ValidityState` keys. */
export type ValidationType = keyof ValidityState;

/**
 * A configured rule: its parameter (`minLength: { parameter: 8 }`) and an optional error message.
 * It holds no value: the control passes its value to the validation set on each evaluation.
 */
export interface RuleConfig<Parameter> {
  readonly parameter: Parameter;
  readonly message?: string;
}

/** Configuration of a built-in check (such as `type`): it always runs, so only its message is configurable. */
export interface MessageRule {
  readonly message?: string;
}

/** Runtime state that affects validation, taken from the element snapshot. */
export interface ValidationContext {
  /** A disabled field is not validated: every rule is `NotApplicable`. */
  readonly disabled: boolean;
  /** Number and time kinds: the user typed something the element cannot parse ("1e"). It counts as a value, not as empty. */
  readonly badInput?: boolean;
  /** Option kinds: values of every enabled option, for the built-in `type` check. */
  readonly available?: readonly string[];
}

export interface ErrorState {
  readonly type: ValidationType;
  readonly isValid: ValidationResultEnum;
  readonly message?: string;
}

/** Result of a validation set: one entry per configured rule, plus the built-in checks. */
export interface RulesState<RuleKey extends string> {
  readonly isValid: ValidationResultEnum;
  readonly errorsState: Readonly<Partial<Record<RuleKey, ErrorState>>>;
}

/** Result of a whole field: its rules plus its custom rules, keyed by custom rule name. */
export interface ValidationsState<RuleKey extends string> extends RulesState<RuleKey> {
  /** Every entry has `type: "customError"`. */
  readonly customErrors: Readonly<Record<string, ErrorState>>;
}
