import { describe, expect, it } from "vitest";
import { InvalidLimitError, InvalidStepError } from "../../errors.js";
import { ValidationResultEnum, type ValidationContext } from "../types.js";
import { TimeValidations, type TimeRules } from "./TimeValidations.js";

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

const enabled: ValidationContext = { disabled: false };
const disabled: ValidationContext = { disabled: true };
/** The user filled in only part of the date: the control's value is "". */
const unreadable: ValidationContext = { disabled: false, badInput: true };

const validate = (rules: TimeRules, value: string, context = enabled) =>
  new TimeValidations(rules).validate(value, context);

const allRules: TimeRules = {
  required: { parameter: true },
  min: { parameter: "2024-01-01" },
  max: { parameter: "2024-12-31" },
  step: { parameter: 1 },
};

describe("TimeValidations", () => {
  describe("required", () => {
    const rules: TimeRules = {
      required: { parameter: true, message: "Pick a date" },
    };

    it("fails when the field is empty", () => {
      expect(validate(rules, "").errorsState.required).toEqual({
        type: "valueMissing",
        result: Invalid,
        message: "Pick a date",
      });
    });

    it.each(["2024-01-31", "00:00"])("passes for %s", (value) => {
      expect(validate(rules, value).errorsState.required?.result).toBe(Valid);
    });

    it("accepts an empty field when its parameter is false", () => {
      const { errorsState } = validate({ required: { parameter: false } }, "");
      expect(errorsState.required?.result).toBe(Valid);
    });
  });

  describe("min and max", () => {
    it("report a value out of range with their message", () => {
      const rules: TimeRules = {
        min: { parameter: "2024-01-10", message: "Too early" },
        max: { parameter: "2024-01-20", message: "Too late" },
      };
      expect(validate(rules, "2024-01-09").errorsState.min).toEqual({
        type: "rangeUnderflow",
        result: Invalid,
        message: "Too early",
      });
      expect(validate(rules, "2024-01-21").errorsState.max).toEqual({
        type: "rangeOverflow",
        result: Invalid,
        message: "Too late",
      });
    });

    it.each([
      { kind: "date", before: "2023-12-31", limit: "2024-01-01", after: "2024-01-02" },
      { kind: "time", before: "08:29", limit: "08:30", after: "08:31" },
      { kind: "datetime-local", before: "2024-01-31T23:59", limit: "2024-02-01T00:00", after: "2024-02-01T00:01" },
      { kind: "month", before: "2023-12", limit: "2024-01", after: "2024-02" },
      { kind: "week", before: "2023-W52", limit: "2024-W01", after: "2024-W02" },
    ])("$kind: the limit itself is allowed ($limit)", ({ before, limit, after }) => {
      const min = (value: string) => validate({ min: { parameter: limit } }, value).errorsState.min?.result;
      expect(min(before)).toBe(Invalid);
      expect(min(limit)).toBe(Valid);
      expect(min(after)).toBe(Valid);

      const max = (value: string) => validate({ max: { parameter: limit } }, value).errorsState.max?.result;
      expect(max(before)).toBe(Valid);
      expect(max(limit)).toBe(Valid);
      expect(max(after)).toBe(Invalid);
    });

    it("treat 08:30 and 08:30:00 as the same time", () => {
      const { errorsState } = validate({ min: { parameter: "08:30:00" }, max: { parameter: "08:30:00" } }, "08:30");
      expect(errorsState.min?.result).toBe(Valid);
      expect(errorsState.max?.result).toBe(Valid);
    });
  });

  describe("badly written min or max", () => {
    it.each([
      { limit: "31/01/2024", reason: "not the input's format" },
      { limit: "2024-1-5", reason: "the zeros are missing" },
      { limit: "", reason: "it is empty" },
      { limit: "2024-02-30", reason: "February has no day 30" },
      { limit: "2023-02-29", reason: "2023 is not a leap year" },
      { limit: "24:00", reason: "the last hour is 23" },
      { limit: "2024-01-31T08:60", reason: "the last minute is 59" },
      { limit: "2024-13", reason: "there is no month 13" },
      { limit: "2023-W53", reason: "2023 has 52 weeks" },
    ])("throws InvalidLimitError for $limit: $reason", ({ limit }) => {
      const error = expect.objectContaining({ limit });
      expect(() => validate({ min: { parameter: limit } }, "2024-01-31")).toThrow(InvalidLimitError);
      expect(() => validate({ min: { parameter: limit } }, "2024-01-31")).toThrow(error);
      expect(() => validate({ max: { parameter: limit } }, "2024-01-31")).toThrow(InvalidLimitError);
      expect(() => validate({ max: { parameter: limit } }, "2024-01-31")).toThrow(error);
    });

    it("throws even if the field is empty", () => {
      expect(() => validate({ min: { parameter: "31/01/2024" } }, "")).toThrow(InvalidLimitError);
      expect(() => validate({ max: { parameter: "31/01/2024" } }, "")).toThrow(InvalidLimitError);
    });

    it.each(["2024-02-29", "2020-W53", "23:59:59", "08:30:00.5"])("accepts %s, which is real", (limit) => {
      const { errorsState } = validate({ min: { parameter: limit }, max: { parameter: limit } }, limit);
      expect(errorsState.min?.result).toBe(Valid);
      expect(errorsState.max?.result).toBe(Valid);
    });
  });

  describe("overnight range (min > max)", () => {
    const nightShift: TimeRules = {
      min: { parameter: "22:00" },
      max: { parameter: "06:00" },
    };

    it.each(["22:00", "23:59", "00:00", "06:00"])("%s is inside 22:00-06:00", (value) => {
      const { errorsState } = validate(nightShift, value);
      expect(errorsState.min?.result).toBe(Valid);
      expect(errorsState.max?.result).toBe(Valid);
    });

    it.each(["06:01", "12:00", "21:59"])("%s is outside 22:00-06:00, and fails both rules", (value) => {
      const { errorsState } = validate(nightShift, value);
      expect(errorsState.min?.result).toBe(Invalid);
      expect(errorsState.max?.result).toBe(Invalid);
    });

    it("exists only for time: with reversed dates, no date passes both rules", () => {
      const { errorsState } = validate(
        { min: { parameter: "2024-12-01" }, max: { parameter: "2024-01-31" } },
        "2024-12-25",
      );
      expect(errorsState.min?.result).toBe(Valid);
      expect(errorsState.max?.result).toBe(Invalid);
    });
  });

  describe("step", () => {
    const check = ({ value, step, min }: { value: string; step: number; min?: string }) =>
      validate(
        {
          step: { parameter: step },
          ...(min === undefined ? {} : { min: { parameter: min } }),
        },
        value,
      ).errorsState.step?.result;

    it("reports a mismatch with its message", () => {
      expect(
        validate({ step: { parameter: 1800, message: "Every half hour" } }, "08:15").errorsState.step,
      ).toEqual({
        type: "stepMismatch",
        result: Invalid,
        message: "Every half hour",
      });
    });

    it.each([
      { kind: "date", unit: "days", step: 7, min: "2024-02-26", valid: "2024-03-04", invalid: "2024-03-05" }, // across February 29
      { kind: "time", unit: "seconds", step: 900, min: "08:10", valid: "08:25", invalid: "08:30" },
      { kind: "datetime-local", unit: "seconds", step: 3600, min: "2024-01-31T23:30", valid: "2024-02-01T00:30", invalid: "2024-02-01T00:00" },
      { kind: "month", unit: "months", step: 3, min: "2023-11", valid: "2024-02", invalid: "2024-03" },
      { kind: "week", unit: "weeks", step: 2, min: "2020-W52", valid: "2021-W01", invalid: "2020-W53" }, // 2020 has 53 weeks
    ])("$kind: with min, steps of $step $unit start at $min", ({ step, min, valid, invalid }) => {
      expect(check({ value: min, step, min })).toBe(Valid);
      expect(check({ value: valid, step, min })).toBe(Valid);
      expect(check({ value: invalid, step, min })).toBe(Invalid);
    });

    it.each([
      { kind: "date", start: "1970-01-01", step: 7, valid: "1970-01-08", invalid: "1970-01-07" },
      { kind: "time", start: "00:00", step: 1800, valid: "08:30", invalid: "08:15" },
      { kind: "datetime-local", start: "1970-01-01T00:00", step: 1800, valid: "2024-01-31T08:30", invalid: "2024-01-31T08:15" },
      { kind: "month", start: "1970-01", step: 3, valid: "2024-04", invalid: "2024-05" },
      { kind: "week", start: "1970-W01", step: 2, valid: "1970-W03", invalid: "1970-W02" },
    ])("$kind: without min, steps start at $start, as in the browser", ({ start, step, valid, invalid }) => {
      expect(check({ value: start, step })).toBe(Valid);
      expect(check({ value: valid, step })).toBe(Valid);
      expect(check({ value: invalid, step })).toBe(Invalid);
    });

    it.each([0, -5, NaN, Infinity])(
      "throws InvalidStepError when the step is %d, even if the field is empty",
      (step) => {
        expect(() => check({ value: "08:30", step })).toThrow(InvalidStepError);
        expect(() => check({ value: "", step })).toThrow(InvalidStepError);
        expect(() => check({ value: "08:30", step })).toThrow(expect.objectContaining({ step }));
      },
    );

    it("is not checked unless it is configured: seconds pass, unlike in the browser", () => {
      const { result, errorsState } = validate({}, "08:30:15");
      expect(result).toBe(Valid);
      expect(errorsState).not.toHaveProperty("step");
    });
  });

  describe("type", () => {
    it("passes for a readable value, without any configuration", () => {
      expect(validate({}, "2024-01-31")).toEqual({
        result: Valid,
        errorsState: {
          type: { type: "badInput", result: Valid, message: undefined },
        },
      });
    });

    it("is the only rule that fails for unreadable input", () => {
      const { result, errorsState } = validate(
        { ...allRules, type: { message: "Incomplete date" } },
        "",
        unreadable,
      );
      expect(result).toBe(Invalid);
      expect(errorsState.type).toEqual({
        type: "badInput",
        result: Invalid,
        message: "Incomplete date",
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
      const { result, errorsState } = validate(optionalRules, "");
      expect(result).toBe(NotApplicable);
      expect(Object.values(errorsState).map((error) => error.result)).toEqual(Array(4).fill(NotApplicable));
    });

    it("reports only `required` when it is required", () => {
      const { result, errorsState } = validate(allRules, "");
      expect(result).toBe(Invalid);
      expect(errorsState.required?.result).toBe(Invalid);
      expect(errorsState.min?.result).toBe(NotApplicable);
      expect(errorsState.type?.result).toBe(NotApplicable);
    });
  });

  it.each([
    { name: "an empty field", value: "", context: disabled },
    { name: "a value out of range", value: "2030-01-01", context: disabled },
    { name: "unreadable input", value: "", context: { disabled: true, badInput: true } },
  ])("validates nothing when it is disabled: $name", ({ value, context }) => {
    const { result, errorsState } = validate(allRules, value, context);
    expect(result).toBe(NotApplicable);
    expect(Object.values(errorsState).map((error) => error.result)).toEqual(Array(5).fill(NotApplicable));
  });
});
