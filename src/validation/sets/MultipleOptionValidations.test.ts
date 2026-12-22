import { describe, expect, it } from "vitest";
import { ValidationResultEnum, type ValidationContext } from "../types";
import { MultipleOptionValidations, type MultipleOptionRules, type MultipleOptionValue } from "./MultipleOptionValidations";

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

/** The values of the options that the user can choose. Disabled options are left out. */
const available = ["red", "green", "yellow", "black"];

const enabled: ValidationContext = { disabled: false, available };
const disabled: ValidationContext = { disabled: true, available };

/** What a multiple select gives to the set: each selected option, keyed by its value. */
const selected = (...options: string[]): MultipleOptionValue => new Map(options.map((option) => [option, option]));

const nothingSelected = selected();

const validate = (rules: MultipleOptionRules, value: MultipleOptionValue, context = enabled) =>
  new MultipleOptionValidations(rules).validate(value, context);

const allRules: MultipleOptionRules = {
  required: { parameter: true },
  minLength: { parameter: 2 },
  maxLength: { parameter: 3 },
};

describe("MultipleOptionValidations", () => {
  describe("required", () => {
    const rules: MultipleOptionRules = {
      required: { parameter: true, message: "Choose at least one color" },
    };

    it("fails when nothing is selected", () => {
      expect(validate(rules, nothingSelected).errorsState.required).toEqual({
        type: "valueMissing",
        result: Invalid,
        message: "Choose at least one color",
      });
    });

    it.each([
      { name: "one option", value: selected("red") },
      { name: "several options", value: selected("red", "green") },
    ])("passes with $name selected", ({ value }) => {
      expect(validate(rules, value).errorsState.required?.result).toBe(Valid);
    });

    it("accepts an empty field when its parameter is false", () => {
      const { errorsState } = validate({ required: { parameter: false } }, nothingSelected);
      expect(errorsState.required?.result).toBe(Valid);
    });
  });

  describe("minLength and maxLength count the selected options", () => {
    it.each([
      { count: 1, value: selected("red"), expected: Invalid },
      { count: 2, value: selected("red", "green"), expected: Valid },
      { count: 3, value: selected("red", "green", "yellow"), expected: Valid },
    ])("minLength 2: $count selected is $expected", ({ value, expected }) => {
      const rules: MultipleOptionRules = { minLength: { parameter: 2, message: "Choose two or more" } };
      expect(validate(rules, value).errorsState.minLength).toEqual({
        type: "tooShort",
        result: expected,
        message: "Choose two or more",
      });
    });

    it.each([
      { count: 1, value: selected("red"), expected: Valid },
      { count: 2, value: selected("red", "green"), expected: Valid },
      { count: 3, value: selected("red", "green", "yellow"), expected: Invalid },
    ])("maxLength 2: $count selected is $expected", ({ value, expected }) => {
      const rules: MultipleOptionRules = { maxLength: { parameter: 2, message: "Choose two at most" } };
      expect(validate(rules, value).errorsState.maxLength).toEqual({
        type: "tooLong",
        result: expected,
        message: "Choose two at most",
      });
    });
  });

  describe("type", () => {
    it("passes when every selected value is an available option, without any configuration", () => {
      expect(validate({}, selected("red", "green"))).toEqual({
        result: Valid,
        errorsState: {
          type: { type: "typeMismatch", result: Valid, message: undefined },
        },
      });
    });

    it.each([
      { name: "none of the selected values is available", value: selected("blue") },
      { name: "only some of the selected values are available", value: selected("red", "blue") },
    ])("fails when $name", ({ value }) => {
      const { result, errorsState } = validate({ type: { message: "Not in the list" } }, value);
      expect(result).toBe(Invalid);
      expect(errorsState.type).toEqual({
        type: "typeMismatch",
        result: Invalid,
        message: "Not in the list",
      });
    });

    it.each([
      { name: "the list is empty", context: { disabled: false, available: [] } },
      { name: "there is no list", context: { disabled: false } },
    ])("fails for any value when $name", ({ context }) => {
      expect(validate({}, selected("red"), context).errorsState.type?.result).toBe(Invalid);
    });
  });

  describe("items of an array field", () => {
    const context: ValidationContext = { disabled: false, available: [1, 2, 3] };

    it("are identified by their keys, which can be numbers", () => {
      const emails = new Map([[1, "ada@example.com"], [2, "grace@example.com"]]);
      const { result, errorsState } = validate(allRules, emails, context);
      expect(result).toBe(Valid);
      expect(errorsState.minLength?.result).toBe(Valid);
      expect(errorsState.type?.result).toBe(Valid);
    });

    it("can have any value: each item's own control validates it", () => {
      const items = new Map<number, unknown>([[1, "not an email"], [2, false], [3, undefined]]);
      expect(validate(allRules, items, context).result).toBe(Valid);
    });

    it("fail when a key is not available", () => {
      const items = new Map([[1, "ada@example.com"], [4, "grace@example.com"]]);
      expect(validate(allRules, items, context).errorsState.type?.result).toBe(Invalid);
    });
  });

  describe("empty field", () => {
    it("passes when it is optional, even with minLength", () => {
      const { required: _required, ...optionalRules } = allRules;
      const { result, errorsState } = validate(optionalRules, nothingSelected);
      expect(result).toBe(NotApplicable);
      expect(errorsState.minLength?.result).toBe(NotApplicable);
      expect(errorsState.maxLength?.result).toBe(NotApplicable);
      expect(errorsState.type?.result).toBe(NotApplicable);
    });

    it("reports only `required` when it is required", () => {
      const { result, errorsState } = validate(allRules, nothingSelected);
      expect(result).toBe(Invalid);
      expect(errorsState.required?.result).toBe(Invalid);
      expect(errorsState.minLength?.result).toBe(NotApplicable);
      expect(errorsState.maxLength?.result).toBe(NotApplicable);
      expect(errorsState.type?.result).toBe(NotApplicable);
    });
  });

  it.each([
    { name: "nothing selected", value: nothingSelected },
    { name: "a value that is not available", value: selected("blue") },
  ])("validates nothing when it is disabled: $name", ({ value }) => {
    const { result, errorsState } = validate(allRules, value, disabled);
    expect(result).toBe(NotApplicable);
    expect(Object.values(errorsState).map((error) => error.result)).toEqual(Array(4).fill(NotApplicable));
  });
});
