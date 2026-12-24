import { describe, expect, it } from "vitest";
import { InvalidStepError } from "../../errors.js";
import { ValidationResultEnum, type ValidationContext } from "../types.js";
import { NumberValidations, type NumberRules } from "./NumberValidations.js";

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

const enabled: ValidationContext = { disabled: false };
const disabled: ValidationContext = { disabled: true };
/** The user typed something that is not a number, such as "1e": the control's value is NaN. */
const unreadable: ValidationContext = { disabled: false, badInput: true };

const validate = (rules: NumberRules, value: number, context = enabled) =>
  new NumberValidations(rules).validate(value, context);

const allRules: NumberRules = {
  required: { parameter: true },
  min: { parameter: 1 },
  max: { parameter: 10 },
  step: { parameter: 1 },
};

describe("NumberValidations", () => {
  describe("required", () => {
    const rules: NumberRules = {
      required: { parameter: true, message: "Age field is mandatory" },
    };

    it("fails when the field is empty (NaN)", () => {
      expect(validate(rules, NaN).errorsState.required).toEqual({
        type: "valueMissing",
        result: Invalid,
        message: "Age field is mandatory",
      });
    });

    it.each([0, -1, 36])("passes for %d: zero is a value", (value) => {
      expect(validate(rules, value).errorsState.required?.result).toBe(Valid);
    });

    it("accepts an empty field when its parameter is false", () => {
      expect(
        validate({ required: { parameter: false } }, NaN).errorsState.required
          ?.result,
      ).toBe(Valid);
    });
  });

  describe("min", () => {
    it.each([
      [17.99, Invalid],
      [18, Valid],
      [19, Valid],
    ])("%d is %s with min 18", (value, expected) => {
      expect(
        validate({ min: { parameter: 18, message: "Adults only" } }, value)
          .errorsState.min,
      ).toEqual({
        type: "rangeUnderflow",
        result: expected,
        message: "Adults only",
      });
    });
  });

  describe("max", () => {
    it.each([
      [119, Valid],
      [120, Valid],
      [120.01, Invalid],
    ])("%d is %s with max 120", (value, expected) => {
      expect(
        validate({ max: { parameter: 120, message: "Too old" } }, value)
          .errorsState.max,
      ).toEqual({
        type: "rangeOverflow",
        result: expected,
        message: "Too old",
      });
    });
  });

  it("has no overnight ranges: with min > max, no number passes both", () => {
    const { errorsState } = validate(
      { min: { parameter: 10 }, max: { parameter: 5 } },
      12,
    );
    expect(errorsState.min?.result).toBe(Valid);
    expect(errorsState.max?.result).toBe(Invalid);
  });

  describe("step", () => {
    const check = ({
      value,
      step,
      min,
    }: {
      value: number;
      step: number;
      min?: number;
    }) =>
      validate(
        {
          step: { parameter: step },
          ...(min === undefined ? {} : { min: { parameter: min } }),
        },
        value,
      ).errorsState.step?.result;

    it("reports a mismatch with its message", () => {
      expect(
        validate({ step: { parameter: 1, message: "Whole years" } }, 1.5)
          .errorsState.step,
      ).toEqual({
        type: "stepMismatch",
        result: Invalid,
        message: "Whole years",
      });
    });

    it.each([
      [-10, Valid],
      [0, Valid],
      [10, Valid],
      [12, Invalid],
    ])(
      "without min, the value must be a multiple of the step: %d is %s with step 5",
      (value, expected) => {
        expect(check({ value, step: 5 })).toBe(expected);
      },
    );

    it.each([
      [7, Valid], // 2, 7, 12…
      [10, Invalid],
    ])(
      "with min, steps start at min: %d is %s with step 5 and min 2",
      (value, expected) => {
        expect(check({ value, step: 5, min: 2 })).toBe(expected);
      },
    );

    it("is not affected by the imprecision of decimals", () => {
      expect(check({ value: 0.3, step: 0.1 })).toBe(Valid); // 0.3 / 0.1 is 2.9999999999999996
      expect(check({ value: 1.1, step: 0.1, min: 0.2 })).toBe(Valid);
      expect(check({ value: 19.99, step: 0.01 })).toBe(Valid);
      expect(check({ value: 0.35, step: 0.1 })).toBe(Invalid);
    });

    it.each([0, -5, NaN, Infinity])(
      "throws InvalidStepError when the step is %d, even if the field is empty",
      (step) => {
        expect(() => check({ value: 10, step })).toThrow(InvalidStepError);
        expect(() => check({ value: NaN, step })).toThrow(InvalidStepError);
        expect(() => check({ value: 10, step })).toThrow(
          expect.objectContaining({ step }),
        );
      },
    );

    it("is not checked unless it is configured: decimals pass, unlike in the browser", () => {
      const { result, errorsState } = validate({}, 1.5);
      expect(result).toBe(Valid);
      expect(errorsState).not.toHaveProperty("step");
    });
  });

  describe("type", () => {
    it("passes for a readable number, without any configuration", () => {
      expect(validate({}, 5)).toEqual({
        result: Valid,
        errorsState: {
          type: { type: "badInput", result: Valid, message: undefined },
        },
      });
    });

    it("is the only rule that fails for unreadable input", () => {
      const { result, errorsState } = validate(
        { ...allRules, type: { message: "Not a number" } },
        NaN,
        unreadable,
      );
      expect(result).toBe(Invalid);
      expect(errorsState.type).toEqual({
        type: "badInput",
        result: Invalid,
        message: "Not a number",
      });
      expect(errorsState.required?.result).toBe(Valid); // the user did type something
      expect(errorsState.min?.result).toBe(NotApplicable);
      expect(errorsState.max?.result).toBe(NotApplicable);
      expect(errorsState.step?.result).toBe(NotApplicable);
    });
  });

  describe("empty field", () => {
    it("passes when it is optional: every rule is NotApplicable", () => {
      const { required: _required, ...optionalRules } = allRules;
      const { result, errorsState } = validate(optionalRules, NaN);
      expect(result).toBe(NotApplicable);
      expect(Object.values(errorsState).map((error) => error.result)).toEqual(
        Array(4).fill(NotApplicable),
      );
    });

    it("reports only `required` when it is required", () => {
      const { result, errorsState } = validate(allRules, NaN);
      expect(result).toBe(Invalid);
      expect(errorsState.required?.result).toBe(Invalid);
      expect(errorsState.min?.result).toBe(NotApplicable);
      expect(errorsState.type?.result).toBe(NotApplicable);
    });
  });

  it.each([
    ["an empty field", NaN, disabled],
    ["a value out of range", 99, disabled],
    ["unreadable input", NaN, { disabled: true, badInput: true }],
  ])("validates nothing when it is disabled: %s", (_case, value, context) => {
    const { result, errorsState } = validate(allRules, value, context);
    expect(result).toBe(NotApplicable);
    expect(Object.values(errorsState).map((error) => error.result)).toEqual(
      Array(5).fill(NotApplicable),
    );
  });
});
