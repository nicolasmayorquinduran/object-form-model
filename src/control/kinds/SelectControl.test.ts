import { describe, expect, it, vi } from "vitest";
import { ElementAdapter, type ElementHandle } from "../../element/adapter.js";
import type { OptionSnapshot, SelectSnapshot } from "../../element/snapshots.js";
import { ElementKind } from "../../element/types.js";
import { KindMismatchError } from "../../errors.js";
import type { RulesFor } from "../../kind/types.js";
import { ValidationResultEnum } from "../../validation/types.js";
import type { ControlInit, CustomRule } from "../types.js";
import { SelectControl, SelectMultipleControl } from "./SelectControl.js";

// Only what a select adds. What every kind shares is in FormControl.test.ts, and the rules in
// SingleOptionValidations.test.ts and MultipleOptionValidations.test.ts.

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

type SelectRules = RulesFor<ElementKind.Select>;
type SelectMultipleRules = RulesFor<ElementKind.SelectMultiple>;

const handle: ElementHandle = { focus: () => {}, blur: () => {} };

// The options, in the order of the element

const placeholder: OptionSnapshot = { value: "", selected: false, disabled: false };
const red: OptionSnapshot = { value: "red", selected: false, disabled: false };
const green: OptionSnapshot = { value: "green", selected: false, disabled: false };

const selectedPlaceholder: OptionSnapshot = { ...placeholder, selected: true };
const selectedRed: OptionSnapshot = { ...red, selected: true };
const selectedGreen: OptionSnapshot = { ...green, selected: true };

describe("SelectControl", () => {
  // The arguments of the constructor

  const init: ControlInit<ElementKind.Select> = { kind: ElementKind.Select, name: "color" };

  const noRules: SelectRules = {};
  const required: SelectRules = { required: { parameter: true, message: "Choose a color" } };

  const emptySnapshot: SelectSnapshot = { disabled: false, multiple: false, options: [] };

  const noElement = new ElementAdapter(emptySnapshot);

  // The elements that the framework reads

  const placeholderElement = new ElementAdapter(
    { ...emptySnapshot, options: [selectedPlaceholder, red, green] },
    handle,
  );
  const redElement = new ElementAdapter({ ...emptySnapshot, options: [placeholder, selectedRed, green] }, handle);

  describe("controlValue", () => {
    it("is empty before any element is read", () => {
      expect(new SelectControl(noElement, noRules, init).controlValue).toBe("");
    });

    it("is the value of the selected option, which is empty for a placeholder", () => {
      const control = new SelectControl(noElement, noRules, init);
      expect(control.update(redElement).controlValue).toBe("red");
      expect(control.update(placeholderElement).controlValue).toBe("");
    });

    it("is empty when no option is selected", () => {
      const nothingSelectedElement = new ElementAdapter({ ...emptySnapshot, options: [red, green] }, handle);
      expect(new SelectControl(noElement, noRules, init).update(nothingSelectedElement).controlValue).toBe("");
    });
  });

  describe("setControlValue", () => {
    it("selects that option, and only that one, in a new control", () => {
      const original = new SelectControl(noElement, noRules, init).update(redElement);
      const changed = original.setControlValue("green");
      expect(changed.data).toEqual({
        controlValue: "green",
        value: "green",
        options: [placeholder, red, selectedGreen],
        disabled: false,
      });
      expect(changed.hasChanged).toBe(true);
      expect(original.data).toEqual({
        controlValue: "red",
        value: "red",
        options: [placeholder, selectedRed, green],
        disabled: false,
      });
    });

    it("selects the placeholder with an empty value", () => {
      const control = new SelectControl(noElement, noRules, init).update(redElement).setControlValue("");
      expect(control.data).toMatchObject({ controlValue: "", options: [selectedPlaceholder, red, green] });
    });

    it("returns the same control when the element that shows that value is read", () => {
      const control = new SelectControl(noElement, noRules, init).update(placeholderElement).setControlValue("red");
      expect(control.update(redElement)).toBe(control);
    });
  });

  describe("a value that is not in the options", () => {
    it("is kept, but it is Invalid and no option is selected", () => {
      const control = new SelectControl(noElement, noRules, init).update(redElement).setControlValue("blue");
      expect(control.data).toEqual({
        controlValue: "blue",
        value: "blue",
        options: [placeholder, red, green],
        disabled: false,
      });
      expect(control.validationState).toMatchObject({
        result: Invalid,
        errorsState: { type: { type: "typeMismatch", result: Invalid } },
      });
    });

    it("is kept when it is given before the element is read, and is Valid once the element has that option", () => {
      const control = new SelectControl(noElement, noRules, init).patchControlValue("red");
      expect(control.controlValue).toBe("red");
      const mounted = control.update(redElement);
      expect(mounted).toMatchObject({ controlValue: "red", initialControlValue: "red", hasChanged: false });
      expect(mounted.validationState.result).toBe(Valid);
    });
  });

  it("reset selects the initial option again", () => {
    const control = new SelectControl(noElement, noRules, init).update(redElement).setControlValue("green").reset();
    expect(control.data).toMatchObject({ controlValue: "red", options: [placeholder, selectedRed, green] });
    expect(control.hasChanged).toBe(false);
  });

  describe("when the options change", () => {
    it("has the new options, and the field has not changed if the same one is selected", () => {
      const blue: OptionSnapshot = { value: "blue", selected: false, disabled: false };
      const moreOptionsElement = new ElementAdapter({ ...emptySnapshot, options: [selectedRed, blue] }, handle);
      const control = new SelectControl(noElement, noRules, init).update(redElement).update(moreOptionsElement);
      expect(control.data.options).toEqual([selectedRed, blue]);
      expect(control.hasChanged).toBe(false);
    });

    it("is still Valid when the selected option becomes disabled, and keeps its value", () => {
      const redDisabledElement = new ElementAdapter(
        { ...emptySnapshot, options: [placeholder, { ...selectedRed, disabled: true }, green] },
        handle,
      );
      const control = new SelectControl(noElement, required, init).update(redElement).update(redDisabledElement);
      expect(control.controlValue).toBe("red");
      expect(control.validationState.result).toBe(Valid);
    });

    it("returns the same control when equal options are read in a new list", () => {
      const sameOptionsElement = new ElementAdapter(
        { ...emptySnapshot, options: [{ ...placeholder }, { ...selectedRed }, { ...green }] },
        handle,
      );
      const control = new SelectControl(noElement, noRules, init).update(redElement);
      expect(control.update(sameOptionsElement)).toBe(control);
    });
  });

  describe("validationState", () => {
    it("when it is required, the placeholder is not enough", () => {
      const control = new SelectControl(noElement, required, init);
      expect(control.update(placeholderElement).validationState).toMatchObject({
        result: Invalid,
        errorsState: { required: { type: "valueMissing", result: Invalid, message: "Choose a color" } },
      });
      expect(control.update(redElement).validationState.result).toBe(Valid);
    });

    it("does not validate a disabled field, but keeps its value", () => {
      const control = new SelectControl(noElement, required, init);
      const disabledPlaceholderElement = new ElementAdapter({ ...placeholderElement.snapshot, disabled: true }, handle);
      expect(control.update(disabledPlaceholderElement).validationState.result).toBe(NotApplicable);

      const disabledRedElement = new ElementAdapter({ ...redElement.snapshot, disabled: true }, handle);
      expect(control.update(disabledRedElement).data).toEqual({
        controlValue: "red",
        value: "red",
        options: [placeholder, selectedRed, green],
        disabled: true,
      });
    });

    it("gives the custom rules the value and the options", () => {
      const validate = vi.fn<CustomRule<ElementKind.Select>["validate"]>(() => Valid);
      const customRules = [{ name: "custom", validate }];
      const control = new SelectControl(noElement, noRules, { ...init, customRules }).update(redElement);
      expect(control.validationState.result).toBe(Valid);
      expect(validate).toHaveBeenCalledWith({
        controlValue: "red",
        value: "red",
        options: [placeholder, selectedRed, green],
        disabled: false,
      });
    });
  });

  it("attributes: the name and whether it is required, without a type", () => {
    expect(new SelectControl(noElement, required, init).attributes).toEqual({ name: "color", required: true });
  });

  it("throws KindMismatchError when the element is a multiple select", () => {
    const multipleElement = new ElementAdapter({ ...emptySnapshot, multiple: true }, handle);
    expect(() => new SelectControl(noElement, noRules, init).update(multipleElement)).toThrow(KindMismatchError);
  });
});

describe("SelectMultipleControl", () => {
  // The arguments of the constructor

  const init: ControlInit<ElementKind.SelectMultiple> = { kind: ElementKind.SelectMultiple, name: "colors" };

  const noRules: SelectMultipleRules = {};
  const required: SelectMultipleRules = { required: { parameter: true, message: "Choose a color" } };

  const emptySnapshot: SelectSnapshot = { disabled: false, multiple: true, options: [] };

  const noElement = new ElementAdapter(emptySnapshot);

  // The elements that the framework reads

  const nothingSelectedElement = new ElementAdapter({ ...emptySnapshot, options: [red, green] }, handle);
  const redElement = new ElementAdapter({ ...emptySnapshot, options: [selectedRed, green] }, handle);
  const redAndGreenElement = new ElementAdapter({ ...emptySnapshot, options: [selectedRed, selectedGreen] }, handle);

  describe("controlValue", () => {
    it("is an empty list before any element is read", () => {
      expect(new SelectMultipleControl(noElement, noRules, init).controlValue).toEqual([]);
    });

    it("is the list of the selected values", () => {
      const control = new SelectMultipleControl(noElement, noRules, init);
      expect(control.update(nothingSelectedElement).controlValue).toEqual([]);
      expect(control.update(redElement).controlValue).toEqual(["red"]);
      expect(control.update(redAndGreenElement).controlValue).toEqual(["red", "green"]);
    });
  });

  describe("setControlValue", () => {
    it("selects those options, and only those, in a new control", () => {
      const original = new SelectMultipleControl(noElement, noRules, init).update(redElement);
      const changed = original.setControlValue(["green"]);
      expect(changed.data).toEqual({ controlValue: ["green"], options: [red, selectedGreen], disabled: false });
      expect(changed.hasChanged).toBe(true);
      expect(original.data).toEqual({ controlValue: ["red"], options: [selectedRed, green], disabled: false });
    });

    it("selects nothing with an empty list", () => {
      const control = new SelectMultipleControl(noElement, noRules, init).update(redAndGreenElement).setControlValue([]);
      expect(control.data).toEqual({ controlValue: [], options: [red, green], disabled: false });
    });
  });

  describe("the order of the values does not matter", () => {
    it("setControlValue returns the same control for the same values in another order", () => {
      const control = new SelectMultipleControl(noElement, noRules, init).update(redAndGreenElement);
      expect(control.setControlValue(["green", "red"])).toBe(control);
    });

    it("is not a change when the initial value has another order than the options", () => {
      const control = new SelectMultipleControl(noElement, noRules, init)
        .patchControlValue(["green", "red"])
        .update(redAndGreenElement);
      expect(control.hasChanged).toBe(false);
    });
  });

  it("keeps a value that is not in the options, but it is Invalid", () => {
    const control = new SelectMultipleControl(noElement, noRules, init)
      .update(nothingSelectedElement)
      .setControlValue(["red", "blue"]);
    expect(control.data).toEqual({ controlValue: ["red", "blue"], options: [selectedRed, green], disabled: false });
    expect(control.validationState).toMatchObject({
      result: Invalid,
      errorsState: { type: { type: "typeMismatch", result: Invalid } },
    });
  });

  it.each([
    { method: "setControlValue", property: "controlValue" },
    { method: "patchControlValue", property: "initialControlValue" },
    { method: "setInitialControlValue", property: "initialControlValue" },
  ] as const)("$method keeps its own list: changing the given one later does nothing", ({ method, property }) => {
    const values = ["red"];
    const control = new SelectMultipleControl(noElement, noRules, init).update(nothingSelectedElement)[method](values);
    values.push("green");
    expect(control[property]).toEqual(["red"]);
  });

  it("reset selects the initial options again", () => {
    const control = new SelectMultipleControl(noElement, noRules, init)
      .update(redElement)
      .setControlValue(["green"])
      .reset();
    expect(control.data).toEqual({ controlValue: ["red"], options: [selectedRed, green], disabled: false });
    expect(control.hasChanged).toBe(false);
  });

  describe("validationState", () => {
    it("when it is required, it needs a selected option", () => {
      const control = new SelectMultipleControl(noElement, required, init);
      expect(control.update(nothingSelectedElement).validationState).toMatchObject({
        result: Invalid,
        errorsState: { required: { type: "valueMissing", result: Invalid, message: "Choose a color" } },
      });
      expect(control.update(redElement).validationState.result).toBe(Valid);
    });

    it("counts the selected options", () => {
      const twoOrMore: SelectMultipleRules = { minLength: { parameter: 2, message: "Choose two or more" } };
      const control = new SelectMultipleControl(noElement, twoOrMore, init);
      expect(control.update(redElement).validationState).toMatchObject({
        result: Invalid,
        errorsState: { minLength: { type: "tooShort", result: Invalid, message: "Choose two or more" } },
      });
      expect(control.update(redAndGreenElement).validationState.result).toBe(Valid);
    });

    it("is Valid when one of the selected options is disabled, and counts it", () => {
      const twoOrMore: SelectMultipleRules = { minLength: { parameter: 2 } };
      const greenDisabledElement = new ElementAdapter(
        { ...emptySnapshot, options: [selectedRed, { ...selectedGreen, disabled: true }] },
        handle,
      );
      const control = new SelectMultipleControl(noElement, twoOrMore, init).update(greenDisabledElement);
      expect(control.controlValue).toEqual(["red", "green"]);
      expect(control.validationState.result).toBe(Valid);
    });

    it("does not validate a disabled field, but keeps its values", () => {
      const twoOrMore: SelectMultipleRules = { minLength: { parameter: 2 } };
      const disabledRedElement = new ElementAdapter({ ...redElement.snapshot, disabled: true }, handle);
      const control = new SelectMultipleControl(noElement, twoOrMore, init).update(disabledRedElement);
      expect(control.validationState.result).toBe(NotApplicable);
      expect(control.data).toEqual({ controlValue: ["red"], options: [selectedRed, green], disabled: true });
    });

    it("gives the custom rules the list of values and the options", () => {
      const validate = vi.fn<CustomRule<ElementKind.SelectMultiple>["validate"]>(() => Valid);
      const customRules = [{ name: "custom", validate }];
      const control = new SelectMultipleControl(noElement, noRules, { ...init, customRules }).update(redElement);
      expect(control.validationState.result).toBe(Valid);
      expect(validate).toHaveBeenCalledWith({
        controlValue: ["red"],
        options: [selectedRed, green],
        disabled: false,
      });
    });
  });

  it("attributes: `multiple`, but not `minLength` and `maxLength`, which a select does not have", () => {
    const rules: SelectMultipleRules = { ...required, minLength: { parameter: 1 }, maxLength: { parameter: 2 } };
    expect(new SelectMultipleControl(noElement, rules, init).attributes).toEqual({
      name: "colors",
      multiple: true,
      required: true,
    });
  });

  it("throws KindMismatchError when the element is a single select", () => {
    const singleElement = new ElementAdapter({ ...emptySnapshot, multiple: false }, handle);
    expect(() => new SelectMultipleControl(noElement, noRules, init).update(singleElement)).toThrow(KindMismatchError);
  });
});
