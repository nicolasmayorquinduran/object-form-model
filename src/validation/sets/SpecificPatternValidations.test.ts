import { describe, expect, it } from "vitest";
import { InvalidPatternError } from "../../errors";
import { ValidationResultEnum, type ValidationContext } from "../types";
import { EmailValidations, UrlValidations } from "./SpecificPatternValidations";

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

const enabled: ValidationContext = { disabled: false };
const disabled: ValidationContext = { disabled: true };

// What email and url share. The text rules themselves are specified in TextValidations.test.ts.
describe.each([
  { name: "EmailValidations", Validations: EmailValidations, valid: "ada@example.com", invalid: "ada" },
  { name: "UrlValidations", Validations: UrlValidations, valid: "https://example.com", invalid: "example" },
])("$name", ({ Validations, valid, invalid }) => {
  it("checks `type` without any configuration", () => {
    expect(new Validations({}).validate(valid, enabled)).toEqual({
      isValid: Valid,
      errorsState: { type: { type: "typeMismatch", isValid: Valid, message: undefined } },
    });
    expect(new Validations({}).validate(invalid, enabled).isValid).toBe(Invalid);
  });

  it("reports the configured message", () => {
    const { errorsState } = new Validations({ type: { message: "Wrong format" } }).validate(invalid, enabled);
    expect(errorsState.type).toEqual({ type: "typeMismatch", isValid: Invalid, message: "Wrong format" });
  });

  it("passes when it is empty and optional: `type` is NotApplicable", () => {
    const { isValid, errorsState } = new Validations({}).validate("", enabled);
    expect(isValid).toBe(NotApplicable);
    expect(errorsState.type?.isValid).toBe(NotApplicable);
  });

  it("reports only `required` when it is empty and required", () => {
    const { isValid, errorsState } = new Validations({ required: { parameter: true } }).validate("", enabled);
    expect(isValid).toBe(Invalid);
    expect(errorsState.required?.isValid).toBe(Invalid);
    expect(errorsState.type?.isValid).toBe(NotApplicable);
  });

  it("is not validated when it is disabled", () => {
    const { isValid, errorsState } = new Validations({}).validate(invalid, disabled);
    expect(isValid).toBe(NotApplicable);
    expect(errorsState.type?.isValid).toBe(NotApplicable);
  });

  it("applies every text rule together with `type`", () => {
    const { isValid, errorsState } = new Validations({
      required: { parameter: true },
      minLength: { parameter: 100 },
      maxLength: { parameter: 3 },
      pattern: { parameter: "[0-9]+" },
    }).validate(valid, enabled);
    expect(isValid).toBe(Invalid);
    expect(errorsState.required?.isValid).toBe(Valid);
    expect(errorsState.minLength?.isValid).toBe(Invalid);
    expect(errorsState.maxLength?.isValid).toBe(Invalid);
    expect(errorsState.pattern?.isValid).toBe(Invalid);
    expect(errorsState.type?.isValid).toBe(Valid);
  });

  it("throws InvalidPatternError when `pattern` is not a regular expression", () => {
    expect(() => new Validations({ pattern: { parameter: "[0-9" } }).validate(valid, enabled)).toThrow(InvalidPatternError);
  });
});

describe("EmailValidations: the browser's definition of a valid email", () => {
  const check = (value: string) => new EmailValidations({}).validate(value, enabled).isValid;

  it.each([
    "ada@example.com",
    "ada.lovelace+news@mail.example.co.uk",
    "ada@localhost", // a domain without a dot is valid
    "o'brien@example.com",
    ".ada.@example.com", // dots at the start or end are valid, unlike in RFC 5322
  ])("accepts %j", (value) => {
    expect(check(value)).toBe(Valid);
  });

  it.each([
    "ada",
    "ada@",
    "@example.com",
    "ada@@example.com",
    "ada lovelace@example.com",
    "ada@example..com",
    "ada@-example.com",
    "ada@example.com.",
    "ada@exam_ple.com",
    "adá@example.com", // only ASCII before the @
    " ada@example.com", // the library doesn't trim
    `ada@${"a".repeat(64)}.com`, // each part of the domain has 63 characters at most
  ])("rejects %j", (value) => {
    expect(check(value)).toBe(Invalid);
  });
});

describe("UrlValidations: an absolute URL", () => {
  const check = (value: string) => new UrlValidations({}).validate(value, enabled).isValid;

  it.each([
    "https://example.com",
    "http://localhost:3000/path?q=1#top",
    "https://münchen.example",
    "mailto:ada@example.com", // any scheme is valid; use `pattern` to allow only https
  ])("accepts %j", (value) => {
    expect(check(value)).toBe(Valid);
  });

  it.each([
    "example.com", // no scheme
    "www.example.com",
    "/about",
    "//example.com",
    "https://",
    "https://exa mple.com",
  ])("rejects %j", (value) => {
    expect(check(value)).toBe(Invalid);
  });
});
