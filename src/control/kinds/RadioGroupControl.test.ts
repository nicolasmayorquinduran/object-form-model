import { describe, expect, it, vi } from "vitest";
import { ElementAdapter, type ElementHandle } from "../../element/adapter.js";
import type { InputSnapshot } from "../../element/snapshots.js";
import { ElementKind } from "../../element/types.js";
import { KindMismatchError } from "../../errors.js";
import type { RulesFor } from "../../kind/types.js";
import { ValidationResultEnum } from "../../validation/types.js";
import type { ControlInit, CustomRule } from "../types.js";
import { RadioGroupControl } from "./RadioGroupControl.js";

// Only what a radio group adds: it has one element per option, and `update` gives them one at a time.
// What every kind shares is in FormControl.test.ts, and its rules in SingleOptionValidations.test.ts.

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

type RadioRules = RulesFor<ElementKind.RadioGroup>;

// The arguments of the constructor

const init: ControlInit<ElementKind.RadioGroup> = { kind: ElementKind.RadioGroup, name: "color" };

const noRules: RadioRules = {};
const required: RadioRules = { required: { parameter: true, message: "Choose a color" } };

// The elements that the framework reads

const redSnapshot: InputSnapshot = {
  disabled: false,
  type: "radio",
  value: "red",
  badInput: false,
  checked: false,
  files: [],
};
const greenSnapshot: InputSnapshot = { ...redSnapshot, value: "green" };

const handle: ElementHandle = { focus: () => {}, blur: () => {} };

const red = new ElementAdapter(redSnapshot, handle);
const checkedRed = new ElementAdapter({ ...redSnapshot, checked: true }, handle);
const disabledRed = new ElementAdapter({ ...redSnapshot, disabled: true }, handle);
const disabledCheckedRed = new ElementAdapter({ ...redSnapshot, disabled: true, checked: true }, handle);

const green = new ElementAdapter(greenSnapshot, handle);
const checkedGreen = new ElementAdapter({ ...greenSnapshot, checked: true }, handle);
const disabledGreen = new ElementAdapter({ ...greenSnapshot, disabled: true }, handle);

describe("RadioGroupControl", () => {
  describe("controlValue", () => {
    it("is empty before any element is read, and there are no options", () => {
      const control = new RadioGroupControl([], noRules, init);
      expect(control.data).toEqual({ controlValue: "", value: "", options: [], disabled: false });
    });

    it("is empty when no option is checked", () => {
      expect(new RadioGroupControl([red, green], noRules, init).controlValue).toBe("");
    });

    it("is the value of the checked option", () => {
      expect(new RadioGroupControl([red, checkedGreen], noRules, init).controlValue).toBe("green");
    });
  });

  describe("update", () => {
    it("adds an option when its value is new, in a new control", () => {
      const original = new RadioGroupControl([], noRules, init).update(red);
      const changed = original.update(green);
      expect(changed.data.options).toEqual([
        { value: "red", selected: false, disabled: false },
        { value: "green", selected: false, disabled: false },
      ]);
      expect(original.data.options).toEqual([{ value: "red", selected: false, disabled: false }]);
    });

    it("replaces the option that has the same value, in the same place", () => {
      const control = new RadioGroupControl([red, green], noRules, init).update(disabledRed);
      expect(control.data.options).toEqual([
        { value: "red", selected: false, disabled: true },
        { value: "green", selected: false, disabled: false },
      ]);
    });

    it("unchecks the other options when one arrives checked", () => {
      const original = new RadioGroupControl([checkedRed, green], noRules, init);
      const changed = original.update(checkedGreen);
      expect(changed.data).toEqual({
        controlValue: "green",
        value: "green",
        options: [
          { value: "red", selected: false, disabled: false },
          { value: "green", selected: true, disabled: false },
        ],
        disabled: false,
      });
      expect(changed.hasChanged).toBe(true);
      expect(original.controlValue).toBe("red");
    });

    it("keeps the checked option when another one arrives unchecked", () => {
      expect(new RadioGroupControl([checkedRed], noRules, init).update(green).controlValue).toBe("red");
    });

    it("returns the same control when the option has not changed", () => {
      const control = new RadioGroupControl([checkedRed, green], noRules, init);
      expect(control.update(new ElementAdapter({ ...redSnapshot, checked: true }, handle))).toBe(control);
    });

    it("throws KindMismatchError when the element is a checkbox", () => {
      const checkbox = new ElementAdapter({ ...redSnapshot, type: "checkbox" }, handle);
      expect(() => new RadioGroupControl([], noRules, init).update(checkbox)).toThrow(KindMismatchError);
    });
  });

  describe("initialControlValue, although the options are read one at a time", () => {
    it.each([
      { name: "first", first: checkedRed, second: green, expected: "red" },
      { name: "last", first: red, second: checkedGreen, expected: "green" },
    ])("is the option that is already checked when it is read $name", ({ first, second, expected }) => {
      const control = new RadioGroupControl([], noRules, init).update(first).update(second);
      expect(control).toMatchObject({ controlValue: expected, initialControlValue: expected, hasChanged: false });
    });

    it("stays empty when the user checks an option that was read unchecked", () => {
      const control = new RadioGroupControl([], noRules, init).update(red).update(green).update(checkedGreen);
      expect(control).toMatchObject({ controlValue: "green", initialControlValue: "", hasChanged: true });
    });

    it("stays as patchControlValue set it", () => {
      const control = new RadioGroupControl([], noRules, init)
        .patchControlValue("red")
        .update(red)
        .update(checkedGreen);
      expect(control).toMatchObject({ controlValue: "green", initialControlValue: "red", hasChanged: true });
    });
  });

  describe("removeElement: an option was unmounted", () => {
    it("drops that option, and keeps the value when it was not the checked one", () => {
      const control = new RadioGroupControl([checkedRed, green], noRules, init).removeElement(green);
      expect(control.data).toEqual({
        controlValue: "red",
        value: "red",
        options: [{ value: "red", selected: true, disabled: false }],
        disabled: false,
      });
    });

    it("the value goes away with the checked option", () => {
      const original = new RadioGroupControl([checkedRed, green], noRules, init);
      const changed = original.removeElement(checkedRed);
      expect(changed.data).toEqual({
        controlValue: "",
        value: "",
        options: [{ value: "green", selected: false, disabled: false }],
        disabled: false,
      });
      expect(original.controlValue).toBe("red");
    });

    it.each([
      { name: "without an element, removes every option", hide: [undefined] },
      { name: "option by option, when the checked one is the last", hide: [green, checkedRed] },
    ])("keeps the value when the whole group is hidden: $name", ({ hide }) => {
      const control = new RadioGroupControl([checkedRed, green], noRules, init);
      const hidden = hide.reduce((current, element) => current.removeElement(element), control);
      expect(hidden.data).toEqual({ controlValue: "red", value: "red", options: [], disabled: false });
      expect(hidden.hasChanged).toBe(false);

      const shown = hidden.update(red).update(green);
      expect(shown.controlValue).toBe("");
      expect(hidden.update(checkedRed).update(green)).toMatchObject({ controlValue: "red", hasChanged: false });
    });

    it("finds the option by its value, even when the rest of the snapshot is old", () => {
      const control = new RadioGroupControl([red, green], noRules, init).update(checkedRed).removeElement(red);
      expect(control.data.options).toEqual([{ value: "green", selected: false, disabled: false }]);
    });

    it("returns the same control when there is no such option", () => {
      const control = new RadioGroupControl([red], noRules, init);
      expect(control.removeElement(green)).toBe(control);
    });
  });

  describe("setControlValue", () => {
    it("checks that option, and only that one, in a new control", () => {
      const original = new RadioGroupControl([checkedRed, green], noRules, init);
      const changed = original.setControlValue("green");
      expect(changed.data).toEqual({
        controlValue: "green",
        value: "green",
        options: [
          { value: "red", selected: false, disabled: false },
          { value: "green", selected: true, disabled: false },
        ],
        disabled: false,
      });
      expect(changed.hasChanged).toBe(true);
      expect(original.controlValue).toBe("red");
    });

    it("unchecks every option with an empty value", () => {
      const control = new RadioGroupControl([checkedRed, green], noRules, init).setControlValue("");
      expect(control.data).toMatchObject({
        controlValue: "",
        options: [{ value: "red", selected: false }, { value: "green", selected: false }],
      });
    });

    it("returns the same control when the element that shows that value is read", () => {
      const control = new RadioGroupControl([red, green], noRules, init).setControlValue("green");
      expect(control.update(checkedGreen)).toBe(control);
    });
  });

  describe("a value that is not in the options", () => {
    it("is kept, but it is Invalid and no option is checked", () => {
      const control = new RadioGroupControl([checkedRed], noRules, init).setControlValue("blue");
      expect(control.data).toEqual({
        controlValue: "blue",
        value: "blue",
        options: [{ value: "red", selected: false, disabled: false }],
        disabled: false,
      });
      expect(control.validationState).toMatchObject({
        result: Invalid,
        errorsState: { type: { type: "typeMismatch", result: Invalid } },
      });
    });

    it("waits for its option: reading the other ones does not remove it", () => {
      const control = new RadioGroupControl([], noRules, init).patchControlValue("green").update(red);
      expect(control.controlValue).toBe("green");

      const mounted = control.update(checkedGreen);
      expect(mounted).toMatchObject({ controlValue: "green", initialControlValue: "green", hasChanged: false });
      expect(mounted.validationState.result).toBe(Valid);
    });

    it("is replaced when another option is checked", () => {
      const control = new RadioGroupControl([red], noRules, init).setControlValue("blue").update(checkedRed);
      expect(control.controlValue).toBe("red");
    });
  });

  it("reset checks the initial option again", () => {
    const control = new RadioGroupControl([checkedRed, green], noRules, init).update(checkedGreen).reset();
    expect(control.data).toMatchObject({
      controlValue: "red",
      options: [{ value: "red", selected: true }, { value: "green", selected: false }],
    });
    expect(control.hasChanged).toBe(false);
  });

  describe("disabled", () => {
    it("the group is disabled only when every option is", () => {
      const control = new RadioGroupControl([disabledRed, green], noRules, init);
      expect(control.isDisabled).toBe(false);
      expect(control.update(disabledGreen).isDisabled).toBe(true);
    });

    it("does not validate a disabled group, but keeps its value", () => {
      expect(new RadioGroupControl([disabledRed, disabledGreen], required, init).validationState.result).toBe(
        NotApplicable,
      );
      expect(new RadioGroupControl([disabledCheckedRed, disabledGreen], required, init).data).toMatchObject({
        controlValue: "red",
        disabled: true,
      });
    });

    it("is still Valid when only the checked option becomes disabled, and keeps its value", () => {
      const control = new RadioGroupControl([checkedRed, green], required, init).update(disabledCheckedRed);
      expect(control.controlValue).toBe("red");
      expect(control.validationState.result).toBe(Valid);
    });
  });

  describe("validationState", () => {
    it("when it is required, it needs a checked option", () => {
      const control = new RadioGroupControl([red, green], required, init);
      expect(control.validationState).toMatchObject({
        result: Invalid,
        errorsState: { required: { type: "valueMissing", result: Invalid, message: "Choose a color" } },
      });
      expect(control.update(checkedGreen).validationState.result).toBe(Valid);
    });

    it("has nothing to check when it is optional and nothing is checked", () => {
      expect(new RadioGroupControl([red, green], noRules, init).validationState.result).toBe(NotApplicable);
    });

    it("gives the custom rules the value and the options, like a select", () => {
      const validate = vi.fn<CustomRule<ElementKind.RadioGroup>["validate"]>(() => Valid);
      const customRules = [{ name: "custom", validate }];
      const control = new RadioGroupControl([checkedRed, green], noRules, { ...init, customRules });
      expect(control.validationState.result).toBe(Valid);
      expect(validate).toHaveBeenCalledWith({
        controlValue: "red",
        value: "red",
        options: [
          { value: "red", selected: true, disabled: false },
          { value: "green", selected: false, disabled: false },
        ],
        disabled: false,
      });
    });
  });

  describe("focusElement", () => {
    it.each([
      { name: "the checked option", redState: {}, greenState: { checked: true }, focused: "green" },
      { name: "the first option when none is checked", redState: {}, greenState: {}, focused: "red" },
      { name: "the first enabled option when none is checked", redState: { disabled: true }, greenState: {}, focused: "green" },
      {
        name: "the first enabled option when the checked one is disabled",
        redState: {},
        greenState: { checked: true, disabled: true },
        focused: "red",
      },
    ])("focuses $name", ({ redState, greenState, focused }) => {
      const focus = vi.fn<(value: string, options?: FocusOptions) => void>();
      const redElement = new ElementAdapter(
        { ...redSnapshot, ...redState },
        { ...handle, focus: (options) => focus("red", options) },
      );
      const greenElement = new ElementAdapter(
        { ...greenSnapshot, ...greenState },
        { ...handle, focus: (options) => focus("green", options) },
      );
      const control = new RadioGroupControl([redElement, greenElement], noRules, init);
      expect(control.focusElement({ preventScroll: true })).toBe(true);
      expect(focus.mock.calls).toEqual([[focused, { preventScroll: true }]]);
    });

    it.each([
      { name: "there are no options", options: [] },
      { name: "every option is disabled", options: [disabledRed, disabledGreen] },
    ])("returns false when $name", ({ options }) => {
      expect(new RadioGroupControl(options, noRules, init).focusElement()).toBe(false);
    });
  });

  it("attributes: the name, the type of each input and whether it is required", () => {
    expect(new RadioGroupControl([], required, init).attributes).toEqual({
      name: "color",
      type: "radio",
      required: true,
    });
  });
});
