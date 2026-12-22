import { describe, expect, it } from "vitest";
import { ValidationResultEnum, type ValidationContext } from "../types";
import { SingleOptionValidations, type SingleOptionRules } from "./SingleOptionValidations";

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

/** The values of the options that the user can choose. Disabled options are left out. */
const available = ["", "red", "green"]; // "" is a placeholder: <option value="">Choose a color</option>

const enabled: ValidationContext = { disabled: false, available };
const disabled: ValidationContext = { disabled: true, available };

const nothingSelected = "";

const validate = (rules: SingleOptionRules, value: string, context = enabled) =>
  new SingleOptionValidations(rules).validate(value, context);

describe("SingleOptionValidations", () => {
  describe("required", () => {
    const rules: SingleOptionRules = {
      required: { parameter: true, message: "Choose a color" },
    };

    it("fails when nothing, or only the placeholder, is selected", () => {
      expect(validate(rules, nothingSelected).errorsState.required).toEqual({
        type: "valueMissing",
        result: Invalid,
        message: "Choose a color",
      });
    });

    it("passes when an option is selected", () => {
      expect(validate(rules, "red").errorsState.required?.result).toBe(Valid);
    });

    it("accepts an empty field when its parameter is false", () => {
      const { errorsState } = validate({ required: { parameter: false } }, nothingSelected);
      expect(errorsState.required?.result).toBe(Valid);
    });
  });

  describe("type", () => {
    it("passes when the selected value is an available option, without any configuration", () => {
      expect(validate({}, "red")).toEqual({
        result: Valid,
        errorsState: {
          type: { type: "typeMismatch", result: Valid, message: undefined },
        },
      });
    });

    it("fails when the selected value is not an available option", () => {
      const { result, errorsState } = validate({ type: { message: "Not in the list" } }, "blue");
      expect(result).toBe(Invalid);
      expect(errorsState.type).toEqual({
        type: "typeMismatch",
        result: Invalid,
        message: "Not in the list",
      });
    });

    it.each([
      { value: "Red", reason: "upper and lower case matter" },
      { value: "re", reason: "it is only part of an option" },
    ])("fails for $value when the option is red: $reason", ({ value }) => {
      expect(validate({}, value).errorsState.type?.result).toBe(Invalid);
    });

    it.each([
      { name: "the list is empty", context: { disabled: false, available: [] } },
      { name: "there is no list", context: { disabled: false } },
    ])("fails for any value when $name", ({ context }) => {
      expect(validate({}, "red", context).errorsState.type?.result).toBe(Invalid);
    });
  });

  describe("empty field", () => {
    it("passes when it is optional", () => {
      const { result, errorsState } = validate({}, nothingSelected);
      expect(result).toBe(NotApplicable);
      expect(errorsState.type?.result).toBe(NotApplicable);
    });

    it("reports only `required` when it is required", () => {
      const { result, errorsState } = validate({ required: { parameter: true } }, nothingSelected);
      expect(result).toBe(Invalid);
      expect(errorsState.required?.result).toBe(Invalid);
      expect(errorsState.type?.result).toBe(NotApplicable);
    });
  });

  it.each([
    { name: "nothing selected", value: nothingSelected },
    { name: "a value that is not available", value: "blue" },
  ])("validates nothing when it is disabled: $name", ({ value }) => {
    const { result, errorsState } = validate({ required: { parameter: true } }, value, disabled);
    expect(result).toBe(NotApplicable);
    expect(errorsState.required?.result).toBe(NotApplicable);
    expect(errorsState.type?.result).toBe(NotApplicable);
  });
});
