import { describe, expect, it } from "vitest";
import { ValidationResultEnum, type ValidationContext } from "../types.js";
import { BooleanValidations, type BooleanRules } from "./BooleanValidations.js";

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

const enabled: ValidationContext = { disabled: false };
const disabled: ValidationContext = { disabled: true };

const checked = true;
const unchecked = false;

const validate = (rules: BooleanRules, value: boolean, context = enabled) =>
  new BooleanValidations(rules).validate(value, context);

describe("BooleanValidations", () => {
  describe("required", () => {
    const rules: BooleanRules = {
      required: { parameter: true, message: "Accept the terms" },
    };

    it("fails when the checkbox is unchecked", () => {
      expect(validate(rules, unchecked)).toEqual({
        result: Invalid,
        errorsState: {
          required: { type: "valueMissing", result: Invalid, message: "Accept the terms" },
        },
      });
    });

    it("passes when the checkbox is checked", () => {
      expect(validate(rules, checked)).toEqual({
        result: Valid,
        errorsState: {
          required: { type: "valueMissing", result: Valid, message: "Accept the terms" },
        },
      });
    });

    it("accepts an unchecked checkbox when its parameter is false", () => {
      const { result, errorsState } = validate({ required: { parameter: false } }, unchecked);
      expect(result).toBe(Valid);
      expect(errorsState.required?.result).toBe(Valid);
    });
  });

  it.each([
    { name: "checked", value: checked },
    { name: "unchecked", value: unchecked },
  ])("has nothing to check without rules: $name", ({ value }) => {
    expect(validate({}, value)).toEqual({ result: NotApplicable, errorsState: {} });
  });

  it.each([
    { name: "checked", value: checked },
    { name: "unchecked", value: unchecked },
  ])("validates nothing when it is disabled: $name", ({ value }) => {
    const { result, errorsState } = validate({ required: { parameter: true } }, value, disabled);
    expect(result).toBe(NotApplicable);
    expect(errorsState.required?.result).toBe(NotApplicable);
  });
});
