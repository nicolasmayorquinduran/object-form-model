import { describe, expect, it } from "vitest";
import { ElementKind } from "./element/types.js";
import {
  DuplicateKeyError,
  FormModelError,
  FormModelErrorCode,
  InvalidAcceptError,
  InvalidLimitError,
  InvalidPatternError,
  InvalidStepError,
  KindMismatchError,
  PayloadError,
  SubscriptionLoopError,
  ToPayloadError,
  type PayloadErrorReason,
} from "./errors.js";

describe("library errors", () => {
  it.each([
    [new DuplicateKeyError("emails", "work"), DuplicateKeyError, FormModelErrorCode.DuplicateKey],
    [new InvalidAcceptError("pdf"), InvalidAcceptError, FormModelErrorCode.InvalidAccept],
    [new InvalidLimitError("31/01/2024"), InvalidLimitError, FormModelErrorCode.InvalidLimit],
    [new InvalidPatternError("[0-9"), InvalidPatternError, FormModelErrorCode.InvalidPattern],
    [new InvalidStepError(0), InvalidStepError, FormModelErrorCode.InvalidStep],
    [new KindMismatchError("email", ElementKind.Email, 'type="text"'), KindMismatchError, FormModelErrorCode.KindMismatch],
    [new PayloadError([{ field: "age", rule: "required" }]), PayloadError, FormModelErrorCode.InvalidPayload],
    [new SubscriptionLoopError(["age"]), SubscriptionLoopError, FormModelErrorCode.SubscriptionLoop],
    [new ToPayloadError("age is empty"), ToPayloadError, FormModelErrorCode.ToPayload],
  ])("%s can be caught by its class, by the base class, or by its code", (error, ErrorClass, code) => {
    expect(error).toBeInstanceOf(ErrorClass);
    expect(error).toBeInstanceOf(FormModelError);
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe(code);
    expect(error.name).toBe(ErrorClass.name);
  });

  it("DuplicateKeyError says which field and which key", () => {
    const error = new DuplicateKeyError("emails", "work");
    expect(error).toMatchObject({ field: "emails", key: "work" });
    expect(error.message).toBe('The array field "emails" already has an item with the key "work".');
  });

  it("InvalidAcceptError says which list is wrong", () => {
    const error = new InvalidAcceptError("image/*, pdf");
    expect(error.accept).toBe("image/*, pdf");
    expect(error.message).toContain("image/*, pdf");
  });

  it("InvalidLimitError says which limit is wrong", () => {
    const error = new InvalidLimitError("31/01/2024");
    expect(error.limit).toBe("31/01/2024");
    expect(error.message).toContain("31/01/2024");
  });

  it("InvalidLimitError says how to write the limit when it is for another kind", () => {
    const error = new InvalidLimitError("08:30", ElementKind.Date);
    expect(error).toMatchObject({ limit: "08:30", kind: ElementKind.Date });
    expect(error.message).toBe(
      'The limit "08:30" is not valid for "input:date". Write it as that input does, for example "2024-01-31".',
    );
  });

  it("InvalidPatternError says which pattern is wrong", () => {
    const error = new InvalidPatternError("[0-9");
    expect(error.pattern).toBe("[0-9");
    expect(error.message).toContain("[0-9");
  });

  it("InvalidStepError says which step is wrong", () => {
    const error = new InvalidStepError(-5);
    expect(error.step).toBe(-5);
    expect(error.message).toContain("-5");
  });

  it("KindMismatchError says which field, what it declares and what it received", () => {
    const error = new KindMismatchError("email", ElementKind.Email, 'type="text"');
    expect(error).toMatchObject({ field: "email", kind: ElementKind.Email, received: 'type="text"' });
    expect(error.message).toBe('The field "email" is declared as "input:email", but its element has type="text".');
  });

  it("SubscriptionLoopError says which fields trigger each other", () => {
    const error = new SubscriptionLoopError(["price", "discount"]);
    expect(error.fields).toEqual(["price", "discount"]);
    expect(error.message).toContain('"price", "discount"');
  });

  it("ToPayloadError keeps the message that the app gives", () => {
    expect(new ToPayloadError("age is empty").message).toBe("age is empty");
  });

  it("PayloadError has every reason, and its message explains them", () => {
    const reasons: readonly PayloadErrorReason[] = [
      { field: "email", rule: "required", message: "Tell us your email" },
      { field: "password", rule: "minLength" },
      { field: "guests", key: "guest-2", rule: "type", message: "Invalid email" },
      { field: "age", rule: "toPayload", message: "age is empty" },
    ];
    const error = new PayloadError(reasons);
    expect(error.reasons).toEqual(reasons);
    expect(error.message).toBe(
      "The payload cannot be created. " +
        '"email" fails "required" (Tell us your email); ' +
        '"password" fails "minLength"; ' +
        '"guests" item "guest-2" fails "type" (Invalid email); ' +
        '"age" fails "toPayload" (age is empty)',
    );
  });
});
