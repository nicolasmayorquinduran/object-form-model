import { describe, expect, it, vi } from "vitest";
import { ElementAdapter, type ElementHandle } from "../../element/adapter.js";
import type { InputSnapshot } from "../../element/snapshots.js";
import { ElementKind } from "../../element/types.js";
import { InvalidLimitError, KindMismatchError } from "../../errors.js";
import type { RulesFor } from "../../kind/types.js";
import { ValidationResultEnum } from "../../validation/types.js";
import type { ControlInit, CustomRule } from "../types.js";
import { TimeControl } from "./TimeControl.js";

// Only what a date or time adds. What every kind shares is in FormControl.test.ts, and each rule in TimeValidations.test.ts.

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

type DateRules = RulesFor<ElementKind.Date>;

// The arguments of the constructor

const init: ControlInit<ElementKind.Date> = { kind: ElementKind.Date, name: "birthday" };

const noRules: DateRules = {};

const emptySnapshot: InputSnapshot = {
  disabled: false,
  type: "date",
  value: "",
  badInput: false,
  checked: false,
  files: [],
};

const noElement = new ElementAdapter(emptySnapshot);

// The elements that the framework reads

const handle: ElementHandle = { focus: () => {}, blur: () => {} };

const emptyElement = new ElementAdapter(emptySnapshot, handle);
const mayElement = new ElementAdapter({ ...emptySnapshot, value: "2024-05-04" }, handle);

/** The user filled in only part of the date, such as the day. The browser gives an empty value and `badInput`. */
const unreadableElement = new ElementAdapter({ ...emptySnapshot, badInput: true }, handle);

/** Every kind, with a value and its limits in its own format. */
const kinds = [
  { kind: ElementKind.Date, type: "date", value: "2024-05-04", min: "2024-05-01", max: "2024-05-31" },
  { kind: ElementKind.Time, type: "time", value: "08:30", min: "08:00", max: "18:00" },
  {
    kind: ElementKind.DatetimeLocal,
    type: "datetime-local",
    value: "2024-05-04T08:30",
    min: "2024-05-01T00:00",
    max: "2024-05-31T23:59",
  },
  { kind: ElementKind.Month, type: "month", value: "2024-05", min: "2024-01", max: "2024-12" },
  { kind: ElementKind.Week, type: "week", value: "2024-W18", min: "2024-W01", max: "2024-W52" },
] as const;

describe("TimeControl", () => {
  describe.each(kinds)("$type", ({ kind, type, value, min, max }) => {
    const element = new ElementAdapter({ ...emptySnapshot, type, value }, handle);

    it("holds the text of the input, in its own format", () => {
      const control = new TimeControl(noElement, noRules, { ...init, kind }).update(element);
      expect(control.controlValue).toBe(value);
    });

    it("validates the value against its limits", () => {
      const control = new TimeControl(noElement, noRules, { ...init, kind }).update(element);
      expect(control.setRules({ min: { parameter: min }, max: { parameter: max } }).validationState.result).toBe(Valid);
      expect(control.setRules({ min: { parameter: max } }).validationState.errorsState.min?.result).toBe(Invalid);
    });

    it("attributes: its type, and the limits as they were written", () => {
      const rules: DateRules = {
        required: { parameter: true },
        min: { parameter: min },
        max: { parameter: max },
        step: { parameter: 2 },
        type: { message: "Complete it" },
      };
      expect(new TimeControl(noElement, rules, { ...init, kind }).attributes).toEqual({
        name: "birthday",
        type,
        required: true,
        min,
        max,
        step: 2,
      });
    });
  });

  it("throws KindMismatchError when the element is of another time kind", () => {
    const timeElement = new ElementAdapter({ ...emptySnapshot, type: "time", value: "08:30" }, handle);
    expect(() => new TimeControl(noElement, noRules, init).update(timeElement)).toThrow(KindMismatchError);
  });

  it("does not validate a disabled field, but keeps its value", () => {
    const rules: DateRules = { min: { parameter: "2024-06-01" } };
    const disabledMayElement = new ElementAdapter({ ...emptySnapshot, disabled: true, value: "2024-05-04" }, handle);
    const control = new TimeControl(noElement, rules, init).update(disabledMayElement);
    expect(control.validationState.result).toBe(NotApplicable);
    expect(control.data).toEqual({
      controlValue: "2024-05-04",
      value: "2024-05-04",
      badInput: false,
      disabled: true,
    });
  });

  it("gives the custom rules the text of the input", () => {
    const validate = vi.fn<CustomRule<ElementKind.Date>["validate"]>(() => Valid);
    const customRules = [{ name: "custom", validate }];
    const control = new TimeControl(noElement, noRules, { ...init, customRules }).update(mayElement);
    expect(control.validationState.result).toBe(Valid);
    expect(validate).toHaveBeenCalledWith({
      controlValue: "2024-05-04",
      value: "2024-05-04",
      badInput: false,
      disabled: false,
    });
  });

  describe("limits written for another kind", () => {
    it.each(kinds.flatMap(({ kind, type }) =>
      kinds.filter((other) => other.kind !== kind).map((other) => ({ kind, type, limit: other.min })),
    ))("a $type field throws InvalidLimitError for the limit $limit", ({ kind, limit }) => {
      const expected = expect.objectContaining({ limit, kind });
      const withMin = new TimeControl(noElement, { min: { parameter: limit } }, { ...init, kind });
      expect(() => withMin.validationState).toThrow(InvalidLimitError);
      expect(() => withMin.validationState).toThrow(expected);

      const withMax = new TimeControl(noElement, { max: { parameter: limit } }, { ...init, kind });
      expect(() => withMax.validationState).toThrow(expected);
    });
  });

  describe("unreadable text: a date that is only partly filled in", () => {
    it("is Invalid, although its value is empty", () => {
      const control = new TimeControl(noElement, noRules, init).update(emptyElement);
      expect(control.validationState.result).toBe(NotApplicable);

      const unreadable = control.update(unreadableElement);
      expect(unreadable.controlValue).toBe("");
      expect(unreadable.validationState).toMatchObject({
        result: Invalid,
        errorsState: { type: { type: "badInput", result: Invalid } },
      });
    });

    it("counts as a change, although its value and the initial one are empty", () => {
      const control = new TimeControl(noElement, noRules, init).update(emptyElement).update(unreadableElement);
      expect(control).toMatchObject({ controlValue: "", initialControlValue: "", hasChanged: true });
    });

    it("stays when setInitialControlValue is called", () => {
      const control = new TimeControl(noElement, noRules, init)
        .update(emptyElement)
        .update(unreadableElement)
        .setInitialControlValue("2024-05-04");
      expect(control).toMatchObject({ controlValue: "", initialControlValue: "2024-05-04", hasChanged: true });
      expect(control.validationState.result).toBe(Invalid);
    });

    it.each(["2024-05-04", ""])('is removed by setControlValue("%s")', (value) => {
      const control = new TimeControl(noElement, noRules, init)
        .update(emptyElement)
        .update(unreadableElement)
        .setControlValue(value);
      expect(control.controlValue).toBe(value);
      expect(control.validationState.result).not.toBe(Invalid);
    });

    it.each(["2024-05-04", ""])('is removed by patchControlValue("%s")', (value) => {
      const control = new TimeControl(noElement, noRules, init)
        .update(emptyElement)
        .update(unreadableElement)
        .patchControlValue(value);
      expect(control).toMatchObject({ controlValue: value, initialControlValue: value, hasChanged: false });
      expect(control.validationState.result).not.toBe(Invalid);
    });

    it("is removed by reset, even when the initial value is empty", () => {
      const control = new TimeControl(noElement, noRules, init)
        .update(emptyElement)
        .update(unreadableElement)
        .reset();
      expect(control).toMatchObject({ controlValue: "", hasChanged: false });
      expect(control.validationState.result).toBe(NotApplicable);
    });
  });
});
