import { ElementKind, type TimeKind } from "./element/types.js";
import type { ItemKey } from "./validation/types.js";

/** Identifies each error the library throws. Stable: safe to log, or to compare with. */
export enum FormModelErrorCode {
  DuplicateKey = "DuplicateKey",
  InvalidAccept = "InvalidAccept",
  InvalidLimit = "InvalidLimit",
  InvalidPattern = "InvalidPattern",
  InvalidStep = "InvalidStep",
  InvalidPayload = "InvalidPayload",
  KindMismatch = "KindMismatch",
  SubscriptionLoop = "SubscriptionLoop",
  ToPayload = "ToPayload",
}

/**
 * Base of every error of the library. The ones it throws are mistakes in the app or in the framework
 * integration. What the user types never throws: it is reported in `validationState`, and `getPayload`
 * returns it in a `PayloadError`.
 */
export abstract class FormModelError extends Error {
  abstract readonly code: FormModelErrorCode;
}

/** Two items of an array field would have the same key. */
export class DuplicateKeyError extends FormModelError {
  override readonly name = "DuplicateKeyError";
  readonly code = FormModelErrorCode.DuplicateKey;

  constructor(
    readonly field: string,
    readonly key: ItemKey,
  ) {
    super(`The array field "${field}" already has an item with the key "${key}".`);
  }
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

  constructor(
    readonly limit: string,
    /** The kind of the field, when the limit is a real date or time but was written for another kind. */
    readonly kind?: TimeKind,
  ) {
    super(
      kind === undefined
        ? `The limit "${limit}" is not a valid date or time. Write it as the input does, for example "2024-01-31" or "08:30".`
        : `The limit "${limit}" is not valid for "${kind}". Write it as that input does, for example "${limitExamples[kind]}".`,
    );
  }
}

const limitExamples: Readonly<Record<TimeKind, string>> = {
  [ElementKind.Date]: "2024-01-31",
  [ElementKind.Time]: "08:30",
  [ElementKind.DatetimeLocal]: "2024-01-31T08:30",
  [ElementKind.Month]: "2024-01",
  [ElementKind.Week]: "2024-W05",
};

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

/** Some subscriptions keep triggering each other, so the form never settles. */
export class SubscriptionLoopError extends FormModelError {
  override readonly name = "SubscriptionLoopError";
  readonly code = FormModelErrorCode.SubscriptionLoop;

  constructor(readonly fields: readonly string[]) {
    super(`The subscriptions of these fields trigger each other without end: ${fields.map((field) => `"${field}"`).join(", ")}.`);
  }
}

/** Thrown by the app inside `toPayload`, when the value cannot be converted. The form reports it in a `PayloadError`. */
export class ToPayloadError extends FormModelError {
  override readonly name = "ToPayloadError";
  readonly code = FormModelErrorCode.ToPayload;
}

/** One reason why the payload cannot be created. */
export interface PayloadErrorReason {
  readonly field: string;
  /** The item, when the reason is about one item of an array field. */
  readonly key?: ItemKey;
  /** The rule that fails (`required`, `minLength`…), the name of a custom rule, or `toPayload`. */
  readonly rule: string;
  /** The message of the rule, or of the `ToPayloadError`. */
  readonly message?: string;
}

/** Why the payload cannot be created. `getPayload` returns it, and never throws it. */
export class PayloadError extends FormModelError {
  override readonly name = "PayloadError";
  readonly code = FormModelErrorCode.InvalidPayload;

  constructor(readonly reasons: readonly PayloadErrorReason[]) {
    super(`The payload cannot be created. ${reasons.map(describeReason).join("; ")}`);
  }
}

function describeReason({ field, key, rule, message }: PayloadErrorReason): string {
  const item = key === undefined ? "" : ` item "${key}"`;
  return `"${field}"${item} fails "${rule}"${message === undefined ? "" : ` (${message})`}`;
}
