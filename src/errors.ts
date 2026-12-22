import type { ElementKind } from "./element/types";

/** Identifies each error the library throws. Stable: safe to log, or to compare with. */
export enum FormModelErrorCode {
  InvalidAccept = "InvalidAccept",
  InvalidLimit = "InvalidLimit",
  InvalidPattern = "InvalidPattern",
  InvalidStep = "InvalidStep",
  KindMismatch = "KindMismatch",
  UnexpectedDisabled = "UnexpectedDisabled",
}

/**
 * Base of every error the library throws. They are all mistakes in the app or in the framework
 * integration. What the user types never throws: it is reported in `validationState`.
 */
export abstract class FormModelError extends Error {
  abstract readonly code: FormModelErrorCode;
}

/** An item of an `accept` rule is not a MIME type, a group such as `image/*`, or an extension with its dot. */
export class InvalidAcceptError extends FormModelError {
  override readonly name = "InvalidAcceptError";
  readonly code = FormModelErrorCode.InvalidAccept;

  constructor(readonly accept: string) {
    super(`The accept list "${accept}" is not valid. Separate its items with commas, and write each one like "application/pdf", "image/*" or ".pdf".`);
  }
}

/** The `min` or `max` of a time field is not a real date or time in the input's own format. */
export class InvalidLimitError extends FormModelError {
  override readonly name = "InvalidLimitError";
  readonly code = FormModelErrorCode.InvalidLimit;

  constructor(readonly limit: string) {
    super(`The limit "${limit}" is not a valid date or time. Write it as the input does, for example "2024-01-31" or "08:30".`);
  }
}

/** A `pattern` rule is not a valid regular expression. */
export class InvalidPatternError extends FormModelError {
  override readonly name = "InvalidPatternError";
  readonly code = FormModelErrorCode.InvalidPattern;

  constructor(readonly pattern: string) {
    super(`The pattern "${pattern}" is not a valid regular expression.`);
  }
}

/** A `step` rule is not a finite number greater than 0. */
export class InvalidStepError extends FormModelError {
  override readonly name = "InvalidStepError";
  readonly code = FormModelErrorCode.InvalidStep;

  constructor(readonly step: number) {
    super(`The step ${step} is not valid: it must be a finite number greater than 0.`);
  }
}

/** The element given for a field is not of the kind that the field declares. */
export class KindMismatchError extends FormModelError {
  override readonly name = "KindMismatchError";
  readonly code = FormModelErrorCode.KindMismatch;

  constructor(
    readonly field: string,
    readonly kind: ElementKind,
    /** What the element was, for example `type="text"`. */
    readonly received: string,
  ) {
    super(`The field "${field}" is declared as "${kind}", but its element has ${received}.`);
  }
}

/** An element arrived disabled, but its field does not declare `canDisable: true`. */
export class UnexpectedDisabledError extends FormModelError {
  override readonly name = "UnexpectedDisabledError";
  readonly code = FormModelErrorCode.UnexpectedDisabled;

  constructor(readonly field: string) {
    super(`The element of "${field}" is disabled, but the field does not declare "canDisable: true".`);
  }
}
