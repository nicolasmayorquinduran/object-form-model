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

/** A configured rule: its parameter and an optional error message. */
export interface RuleConfig<Parameter> {
  readonly value: Parameter;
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

/** Result of a whole field: its rules plus its custom validators, keyed by validator name. */
export interface ValidationsState<RuleKey extends string> extends RulesState<RuleKey> {
  /** Every entry has `type: "customError"`. */
  readonly customErrors: Readonly<Record<string, ErrorState>>;
}
