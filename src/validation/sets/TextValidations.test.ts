import { describe, expect, it } from "vitest";
import { InvalidPatternError } from "../../errors.js";
import { ValidationResultEnum, type ValidationContext } from "../types.js";
import { TextValidations, type TextRules } from "./TextValidations.js";

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

const enabled: ValidationContext = { disabled: false };
const disabled: ValidationContext = { disabled: true };

const validate = (rules: TextRules, value: string, context = enabled) =>
  new TextValidations(rules).validate(value, context);

describe("TextValidations", () => {
  describe("without rules", () => {
    it.each(["", "hello"])("has nothing to evaluate for %j", (value) => {
      expect(validate({}, value)).toEqual({ result: NotApplicable, errorsState: {} });
    });
  });

  describe("required", () => {
    const rules: TextRules = { required: { parameter: true, message: "Tell us your name" } };

    it("fails when the value is empty", () => {
      expect(validate(rules, "")).toEqual({
        result: Invalid,
        errorsState: { required: { type: "valueMissing", result: Invalid, message: "Tell us your name" } },
      });
    });

    it("passes when there is a value", () => {
      expect(validate(rules, "Ada").errorsState.required?.result).toBe(Valid);
    });

    it("counts spaces as a value, as the browser does", () => {
      expect(validate(rules, "  ").errorsState.required?.result).toBe(Valid);
    });

    it("accepts an empty value when its parameter is false", () => {
      expect(validate({ required: { parameter: false } }, "").errorsState.required?.result).toBe(Valid);
    });
  });

  describe("minLength", () => {
    const rules: TextRules = { minLength: { parameter: 3, message: "Too short" } };

    it.each([
      ["ab", Invalid],
      ["abc", Valid],
      ["abcd", Valid],
    ])("%j is %s", (value, expected) => {
      expect(validate(rules, value).errorsState.minLength).toEqual({
        type: "tooShort",
        result: expected,
        message: "Too short",
      });
    });
  });

  describe("maxLength", () => {
    const rules: TextRules = { maxLength: { parameter: 3, message: "Too long" } };

    it.each([
      ["ab", Valid],
      ["abc", Valid],
      ["abcd", Invalid],
    ])("%j is %s", (value, expected) => {
      expect(validate(rules, value).errorsState.maxLength).toEqual({
        type: "tooLong",
        result: expected,
        message: "Too long",
      });
    });

    it("measures like `string.length`, as the browser does: an emoji can count as 2", () => {
      expect(validate({ maxLength: { parameter: 1 } }, "😀").errorsState.maxLength?.result).toBe(Invalid);
    });
  });

  describe("pattern", () => {
    const check = (parameter: string, value: string) =>
      validate({ pattern: { parameter } }, value).errorsState.pattern?.result;

    it("reports a mismatch with its message", () => {
      expect(validate({ pattern: { parameter: "[0-9]+", message: "Digits only" } }, "abc").errorsState.pattern).toEqual({
        type: "patternMismatch",
        result: Invalid,
        message: "Digits only",
      });
    });

    it("must match the whole value, not a part of it", () => {
      expect(check("[0-9]+", "123")).toBe(Valid);
      expect(check("[0-9]+", "123a")).toBe(Invalid);
      expect(check("[0-9]+", "a123")).toBe(Invalid);
    });

    it("applies the whole-value match to every alternative", () => {
      expect(check("cat|dog", "dog")).toBe(Valid);
      expect(check("cat|dog", "cats")).toBe(Invalid);
      expect(check("cat|dog", "hotdog")).toBe(Invalid);
    });

    it("supports Unicode classes, as the browser does", () => {
      expect(check("\\p{L}+", "ñandú")).toBe(Valid);
    });

    it.each(["", "123"])("throws InvalidPatternError when it is not a regular expression, even for %j", (value) => {
      expect(() => check("[0-9", value)).toThrow(InvalidPatternError);
      expect(() => check("[0-9", value)).toThrow(expect.objectContaining({ pattern: "[0-9" }));
    });
  });

  describe("empty optional field", () => {
    it("passes: every rule except `required` is NotApplicable", () => {
      const { result, errorsState } = validate(
        { minLength: { parameter: 3 }, maxLength: { parameter: 5 }, pattern: { parameter: "[0-9]+" } },
        "",
      );
      expect(result).toBe(NotApplicable);
      expect(errorsState.minLength?.result).toBe(NotApplicable);
      expect(errorsState.maxLength?.result).toBe(NotApplicable);
      expect(errorsState.pattern?.result).toBe(NotApplicable);
    });

    it("reports only `required` when the field is required", () => {
      const { result, errorsState } = validate({ required: { parameter: true }, minLength: { parameter: 3 } }, "");
      expect(result).toBe(Invalid);
      expect(errorsState.required?.result).toBe(Invalid);
      expect(errorsState.minLength?.result).toBe(NotApplicable);
    });
  });

  describe("disabled field", () => {
    it.each(["", "a"])("is not validated for %j", (value) => {
      const { result, errorsState } = validate(
        { required: { parameter: true }, minLength: { parameter: 3 } },
        value,
        disabled,
      );
      expect(result).toBe(NotApplicable);
      expect(errorsState.required?.result).toBe(NotApplicable);
      expect(errorsState.minLength?.result).toBe(NotApplicable);
    });
  });

  describe("several rules", () => {
    it("is Invalid when one fails, and still reports the ones that pass", () => {
      const { result, errorsState } = validate(
        { required: { parameter: true }, minLength: { parameter: 8 }, pattern: { parameter: "[a-z]+" } },
        "short",
      );
      expect(result).toBe(Invalid);
      expect(errorsState.required?.result).toBe(Valid);
      expect(errorsState.minLength?.result).toBe(Invalid);
      expect(errorsState.pattern?.result).toBe(Valid);
    });

    it("contains only the configured rules, with no built-in `type` check", () => {
      expect(Object.keys(validate({ minLength: { parameter: 1 } }, "a").errorsState)).toEqual(["minLength"]);
    });
  });
});
