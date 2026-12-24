import { describe, expect, it } from "vitest";
import { InvalidPatternError } from "../../errors.js";
import { ValidationResultEnum, type ValidationContext } from "../types.js";
import { ColorValidations, EmailValidations, UrlValidations } from "./SpecificPatternValidations.js";

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

const enabled: ValidationContext = { disabled: false };
const disabled: ValidationContext = { disabled: true };

// What email, url and color share. The text rules themselves are specified in TextValidations.test.ts.
describe.each([
  { name: "EmailValidations", Validations: EmailValidations, valid: "ada@example.com", invalid: "ada" },
  { name: "UrlValidations", Validations: UrlValidations, valid: "https://example.com", invalid: "example" },
  { name: "ColorValidations", Validations: ColorValidations, valid: "#1e90ff", invalid: "red" },
])("$name", ({ Validations, valid, invalid }) => {
  it("checks `type` without any configuration", () => {
    expect(new Validations({}).validate(valid, enabled)).toEqual({
      result: Valid,
      errorsState: { type: { type: "typeMismatch", result: Valid, message: undefined } },
    });
    expect(new Validations({}).validate(invalid, enabled).result).toBe(Invalid);
  });

  it("reports the configured message", () => {
    const { errorsState } = new Validations({ type: { message: "Wrong format" } }).validate(invalid, enabled);
    expect(errorsState.type).toEqual({ type: "typeMismatch", result: Invalid, message: "Wrong format" });
  });

  it("passes when it is empty and optional: `type` is NotApplicable", () => {
    const { result, errorsState } = new Validations({}).validate("", enabled);
    expect(result).toBe(NotApplicable);
    expect(errorsState.type?.result).toBe(NotApplicable);
  });

  it("reports only `required` when it is empty and required", () => {
    const { result, errorsState } = new Validations({ required: { parameter: true } }).validate("", enabled);
    expect(result).toBe(Invalid);
    expect(errorsState.required?.result).toBe(Invalid);
    expect(errorsState.type?.result).toBe(NotApplicable);
  });

  it("is not validated when it is disabled", () => {
    const { result, errorsState } = new Validations({}).validate(invalid, disabled);
    expect(result).toBe(NotApplicable);
    expect(errorsState.type?.result).toBe(NotApplicable);
  });

  it("applies every text rule together with `type`", () => {
    const { result, errorsState } = new Validations({
      required: { parameter: true },
      minLength: { parameter: 100 },
      maxLength: { parameter: 3 },
      pattern: { parameter: "[0-9]+" },
    }).validate(valid, enabled);
    expect(result).toBe(Invalid);
    expect(errorsState.required?.result).toBe(Valid);
    expect(errorsState.minLength?.result).toBe(Invalid);
    expect(errorsState.maxLength?.result).toBe(Invalid);
    expect(errorsState.pattern?.result).toBe(Invalid);
    expect(errorsState.type?.result).toBe(Valid);
  });

  it("still checks `type` when the value matches the configured `pattern`", () => {
    const { result, errorsState } = new Validations({ pattern: { parameter: ".*" } }).validate(invalid, enabled);
    expect(result).toBe(Invalid);
    expect(errorsState.pattern?.result).toBe(Valid);
    expect(errorsState.type?.result).toBe(Invalid);
  });

  it("throws InvalidPatternError when `pattern` is not a regular expression", () => {
    expect(() => new Validations({ pattern: { parameter: "[0-9" } }).validate(valid, enabled)).toThrow(InvalidPatternError);
  });
});

describe("EmailValidations: the browser's definition of a valid email", () => {
  const check = (value: string) => new EmailValidations({}).validate(value, enabled).result;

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
  const check = (value: string) => new UrlValidations({}).validate(value, enabled).result;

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

describe("ColorValidations: #rrggbb", () => {
  const check = (value: string) => new ColorValidations({}).validate(value, enabled).result;

  it.each(["#1e90ff", "#1E90FF", "#000000"])("accepts %j", (value) => {
    expect(check(value)).toBe(Valid);
  });

  it.each([
    "1e90ff", // no #
    "#fff", // no short form
    "#1e90ff80", // no transparency
    "#1e90fg", // g is not a hexadecimal digit
    "red",
    "rgb(30, 144, 255)",
    " #1e90ff ", // the library doesn't trim
  ])("rejects %j", (value) => {
    expect(check(value)).toBe(Invalid);
  });
});
