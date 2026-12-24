import { describe, expect, it, vi } from "vitest";
import { ElementAdapter, type ElementHandle } from "../../element/adapter.js";
import type { InputSnapshot } from "../../element/snapshots.js";
import { ElementKind } from "../../element/types.js";
import { KindMismatchError } from "../../errors.js";
import type { RulesFor } from "../../kind/types.js";
import { ValidationResultEnum } from "../../validation/types.js";
import type { ControlInit, CustomRule } from "../types.js";
import { CheckboxControl } from "./CheckboxControl.js";

// Only what a checkbox adds. What every kind shares is in FormControl.test.ts, and its rule in BooleanValidations.test.ts.

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

type CheckboxRules = RulesFor<ElementKind.Checkbox>;

// The arguments of the constructor

const init: ControlInit<ElementKind.Checkbox> = { kind: ElementKind.Checkbox, name: "terms" };

const noRules: CheckboxRules = {};
const required: CheckboxRules = { required: { parameter: true, message: "Accept the terms" } };

const uncheckedSnapshot: InputSnapshot = {
  disabled: false,
  type: "checkbox",
  value: "optionA",
  badInput: false,
  checked: false,
  files: [],
};

const noElement = new ElementAdapter({ ...uncheckedSnapshot, value: "" });

// The elements that the framework reads

const handle: ElementHandle = { focus: () => {}, blur: () => {} };

const uncheckedElement = new ElementAdapter(uncheckedSnapshot, handle);
const checkedElement = new ElementAdapter({ ...uncheckedSnapshot, checked: true }, handle);

describe("CheckboxControl", () => {
  describe("controlValue", () => {
    it("is false before any element is read", () => {
      expect(new CheckboxControl(noElement, noRules, init).controlValue).toBe(false);
    });

    it("is whether the element is checked, not its `value`", () => {
      const control = new CheckboxControl(noElement, noRules, init);
      expect(control.update(checkedElement).controlValue).toBe(true);
      expect(control.update(uncheckedElement).controlValue).toBe(false);
    });

    it("starts unchanged when the first element is already checked", () => {
      const control = new CheckboxControl(noElement, noRules, init).update(checkedElement);
      expect(control).toMatchObject({ controlValue: true, initialControlValue: true, hasChanged: false });
    });

    it("does not change when only the element's `value` changes", () => {
      const optionBElement = new ElementAdapter({ ...uncheckedSnapshot, value: "optionB" }, handle);
      const control = new CheckboxControl(noElement, noRules, init).update(uncheckedElement).update(optionBElement);
      expect(control).toMatchObject({ controlValue: false, hasChanged: false });
      expect(control.data.value).toBe("optionB");
    });
  });

  describe("setControlValue", () => {
    it.each([
      { name: "checks it", element: uncheckedElement, controlValue: true },
      { name: "unchecks it", element: checkedElement, controlValue: false },
    ])("$name: `checked` changes with it, and `value` stays the same", ({ element, controlValue }) => {
      const original = new CheckboxControl(noElement, noRules, init).update(element);
      const changed = original.setControlValue(controlValue);
      expect(changed.data).toEqual({ controlValue, checked: controlValue, value: "optionA", disabled: false });
      expect(changed.hasChanged).toBe(true);
      expect(original.data).toEqual({
        controlValue: !controlValue,
        checked: !controlValue,
        value: "optionA",
        disabled: false,
      });
    });

    it("returns the same control when the element that shows that value is read", () => {
      const control = new CheckboxControl(noElement, noRules, init).update(uncheckedElement).setControlValue(true);
      expect(control.update(checkedElement)).toBe(control);
    });
  });

  it("reset unchecks a checkbox that started unchecked", () => {
    const control = new CheckboxControl(noElement, noRules, init).update(uncheckedElement).update(checkedElement);
    expect(control.reset().data).toMatchObject({ controlValue: false, checked: false });
  });

  describe("validationState", () => {
    it("when it is required, it has to be checked", () => {
      const control = new CheckboxControl(noElement, required, init);
      expect(control.update(uncheckedElement).validationState).toMatchObject({
        result: Invalid,
        errorsState: { required: { type: "valueMissing", result: Invalid, message: "Accept the terms" } },
      });
      expect(control.update(checkedElement).validationState.result).toBe(Valid);
    });

    it("has nothing to check when it is optional", () => {
      const control = new CheckboxControl(noElement, noRules, init);
      expect(control.update(uncheckedElement).validationState.result).toBe(NotApplicable);
      expect(control.update(checkedElement).validationState.result).toBe(NotApplicable);
    });

    it("does not validate a disabled field, but keeps whether it is checked", () => {
      const control = new CheckboxControl(noElement, required, init);
      const disabledElement = new ElementAdapter({ ...uncheckedSnapshot, disabled: true }, handle);
      expect(control.update(disabledElement).validationState.result).toBe(NotApplicable);

      const disabledCheckedElement = new ElementAdapter({ ...uncheckedSnapshot, disabled: true, checked: true }, handle);
      expect(control.update(disabledCheckedElement).data).toEqual({
        controlValue: true,
        checked: true,
        value: "optionA",
        disabled: true,
      });
    });

    it("gives the custom rules `checked` and the element's `value`", () => {
      const validate = vi.fn<CustomRule<ElementKind.Checkbox>["validate"]>(() => Valid);
      const customRules = [{ name: "custom", validate }];
      const control = new CheckboxControl(noElement, noRules, { ...init, customRules }).update(checkedElement);
      expect(control.validationState.result).toBe(Valid);
      expect(validate).toHaveBeenCalledWith({
        controlValue: true,
        checked: true,
        value: "optionA",
        disabled: false,
      });
    });
  });

  it("attributes: the name, the type and whether it is required", () => {
    expect(new CheckboxControl(noElement, required, init).attributes).toEqual({
      name: "terms",
      type: "checkbox",
      required: true,
    });
  });

  it("throws KindMismatchError when the element is a radio", () => {
    const radioElement = new ElementAdapter({ ...uncheckedSnapshot, type: "radio" }, handle);
    expect(() => new CheckboxControl(noElement, noRules, init).update(radioElement)).toThrow(KindMismatchError);
  });
});
