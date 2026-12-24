import { describe, expect, it, vi } from "vitest";
import { ElementAdapter, type ElementHandle } from "../../element/adapter.js";
import type { InputSnapshot } from "../../element/snapshots.js";
import { ElementKind } from "../../element/types.js";
import { KindMismatchError } from "../../errors.js";
import type { RulesFor } from "../../kind/types.js";
import { ValidationResultEnum } from "../../validation/types.js";
import type { ControlInit, CustomRule } from "../types.js";
import { NumberControl } from "./NumberControl.js";

// Only what a number adds. What every kind shares is in FormControl.test.ts, and each rule in NumberValidations.test.ts.

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

type NumberRules = RulesFor<ElementKind.Number>;

// The arguments of the constructor

const init: ControlInit<ElementKind.Number> = { kind: ElementKind.Number, name: "age" };
const rangeInit: ControlInit<ElementKind.Range> = { kind: ElementKind.Range, name: "volume" };

const noRules: NumberRules = {};

const emptySnapshot: InputSnapshot = {
  disabled: false,
  type: "number",
  value: "",
  badInput: false,
  checked: false,
  files: [],
};

const noElement = new ElementAdapter(emptySnapshot);
const noRangeElement = new ElementAdapter({ ...emptySnapshot, type: "range" });

// The elements that the framework reads

const handle: ElementHandle = { focus: () => {}, blur: () => {} };

const emptyElement = new ElementAdapter(emptySnapshot, handle);
const element18 = new ElementAdapter({ ...emptySnapshot, value: "18" }, handle);
const rangeElement50 = new ElementAdapter({ ...emptySnapshot, type: "range", value: "50" }, handle);

/** The user typed something that is not a number, such as "1e". The browser gives an empty value and `badInput`. */
const unreadableElement = new ElementAdapter({ ...emptySnapshot, badInput: true }, handle);

describe("NumberControl", () => {
  describe("controlValue", () => {
    it.each([
      { text: "18", expected: 18 },
      { text: "0", expected: 0 },
      { text: "-5", expected: -5 },
      { text: "1.50", expected: 1.5 },
      { text: "1e3", expected: 1000 },
    ])('reads "$text" as the number $expected', ({ text, expected }) => {
      const element = new ElementAdapter({ ...emptySnapshot, value: text }, handle);
      expect(new NumberControl(noElement, noRules, init).update(element).controlValue).toBe(expected);
    });

    it("is NaN, not 0, when the field is empty", () => {
      expect(new NumberControl(noElement, noRules, init).update(emptyElement).controlValue).toBe(NaN);
    });

    it("is NaN when the text is unreadable", () => {
      expect(new NumberControl(noElement, noRules, init).update(unreadableElement).controlValue).toBe(NaN);
    });

    it("an empty field that stays empty has not changed", () => {
      const control = new NumberControl(noElement, noRules, init).update(emptyElement);
      expect(control.hasChanged).toBe(false);
      expect(control.setControlValue(NaN)).toBe(control);
    });
  });

  describe("setControlValue", () => {
    it.each([18, 0, -5, 1.5])("holds the number %d", (value) => {
      const control = new NumberControl(noElement, noRules, init).update(emptyElement).setControlValue(value);
      expect(control).toMatchObject({ controlValue: value, initialControlValue: NaN, hasChanged: true });
    });

    it("also changes the text that the custom rules and toPayload receive as `value`", () => {
      const control = new NumberControl(noElement, noRules, init).update(element18).setControlValue(1.5);
      expect(control.data).toEqual({ controlValue: 1.5, value: "1.5", badInput: false, disabled: false });
    });

    it("empties the field with NaN", () => {
      const rules: NumberRules = { required: { parameter: true } };
      const control = new NumberControl(noElement, rules, init).update(element18).setControlValue(NaN);
      expect(control).toMatchObject({ controlValue: NaN, initialControlValue: 18, hasChanged: true });
      expect(control.validationState.errorsState.required?.result).toBe(Invalid);
    });

    it.each([
      { value: 18, element: element18 },
      { value: NaN, element: emptyElement },
    ])("setControlValue($value) returns the same control when the element that shows that value is read", ({ value, element }) => {
      const element5 = new ElementAdapter({ ...emptySnapshot, value: "5" }, handle);
      const control = new NumberControl(noElement, noRules, init).update(element5).setControlValue(value);
      expect(control.update(element)).toBe(control);
    });
  });

  describe('unreadable text, such as "1e"', () => {
    it("is Invalid, although its value is NaN like the one of an empty field", () => {
      const control = new NumberControl(noElement, noRules, init).update(emptyElement);
      expect(control.validationState.result).toBe(NotApplicable);
      expect(control.update(unreadableElement).validationState).toMatchObject({
        result: Invalid,
        errorsState: { type: { type: "badInput", result: Invalid } },
      });
    });

    it("counts as a change, although its value and the initial one are NaN", () => {
      const control = new NumberControl(noElement, noRules, init).update(emptyElement).update(unreadableElement);
      expect(control).toMatchObject({ controlValue: NaN, initialControlValue: NaN, hasChanged: true });
    });

    it("stays when setInitialControlValue is called", () => {
      const control = new NumberControl(noElement, noRules, init)
        .update(emptyElement)
        .update(unreadableElement)
        .setInitialControlValue(18);
      expect(control).toMatchObject({ controlValue: NaN, initialControlValue: 18, hasChanged: true });
      expect(control.validationState.result).toBe(Invalid);
    });

    it.each([18, NaN])("is removed by patchControlValue(%d)", (value) => {
      const control = new NumberControl(noElement, noRules, init)
        .update(emptyElement)
        .update(unreadableElement)
        .patchControlValue(value);
      expect(control).toMatchObject({ controlValue: value, initialControlValue: value, hasChanged: false });
      expect(control.validationState.result).not.toBe(Invalid);
    });

    it.each([18, NaN])("is removed by setControlValue(%d)", (value) => {
      const control = new NumberControl(noElement, noRules, init)
        .update(emptyElement)
        .update(unreadableElement)
        .setControlValue(value);
      expect(control.controlValue).toBe(value);
      expect(control.validationState.result).not.toBe(Invalid);
    });

    it("is removed by reset, even when the initial value is empty", () => {
      const control = new NumberControl(noElement, noRules, init)
        .update(emptyElement)
        .update(unreadableElement)
        .reset();
      expect(control).toMatchObject({ controlValue: NaN, hasChanged: false });
      expect(control.validationState.result).toBe(NotApplicable);
    });
  });

  describe("validationState", () => {
    it("validates the number, not its text", () => {
      const rules: NumberRules = { min: { parameter: 18, message: "Adults only" } };
      const element9 = new ElementAdapter({ ...emptySnapshot, value: "9" }, handle);
      const control = new NumberControl(noElement, rules, init);
      expect(control.update(element9).validationState).toMatchObject({
        result: Invalid,
        errorsState: { min: { type: "rangeUnderflow", result: Invalid, message: "Adults only" } },
      });
      expect(control.update(element18).validationState.result).toBe(Valid);
    });

    it("does not validate a disabled field, but keeps its number", () => {
      const rules: NumberRules = { min: { parameter: 18 } };
      const disabledElement9 = new ElementAdapter({ ...emptySnapshot, disabled: true, value: "9" }, handle);
      const control = new NumberControl(noElement, rules, init).update(disabledElement9);
      expect(control.validationState.result).toBe(NotApplicable);
      expect(control.data).toEqual({ controlValue: 9, value: "9", badInput: false, disabled: true });
    });

    it("gives the custom rules the number, and the text of the input as `value`", () => {
      const validate = vi.fn<CustomRule<ElementKind.Number>["validate"]>(() => Valid);
      const customRules = [{ name: "custom", validate }];
      const control = new NumberControl(noElement, noRules, { ...init, customRules }).update(element18);
      expect(control.validationState.result).toBe(Valid);
      expect(validate).toHaveBeenCalledWith({
        controlValue: 18,
        value: "18",
        badInput: false,
        disabled: false,
      });
    });
  });

  it("attributes: the limits and the step, and the type of the input even when the type rule has a message", () => {
    const rules: NumberRules = {
      required: { parameter: true },
      min: { parameter: 0 },
      max: { parameter: 120 },
      step: { parameter: 0.5 },
      type: { message: "Write a number" },
    };
    expect(new NumberControl(noElement, rules, init).attributes).toEqual({
      name: "age",
      type: "number",
      required: true,
      min: 0,
      max: 120,
      step: 0.5,
    });
  });

  describe("range", () => {
    it("works like a number, with its own type", () => {
      const rules: RulesFor<ElementKind.Range> = { max: { parameter: 40 } };
      const control = new NumberControl(noRangeElement, rules, rangeInit).update(rangeElement50);
      expect(control.controlValue).toBe(50);
      expect(control.validationState.result).toBe(Invalid);
      expect(control.attributes).toEqual({ name: "volume", type: "range", max: 40 });
    });

    it("throws KindMismatchError when a number field gets a range, or a range field gets a number", () => {
      const numberControl = new NumberControl(noElement, noRules, init);
      const rangeControl = new NumberControl(noRangeElement, noRules, rangeInit);
      expect(() => numberControl.update(rangeElement50)).toThrow(KindMismatchError);
      expect(() => rangeControl.update(element18)).toThrow(KindMismatchError);
    });
  });
});
