import { describe, expect, it } from "vitest";
import { ElementAdapter, type ElementHandle } from "../../element/adapter.js";
import type { InputSnapshot } from "../../element/snapshots.js";
import { ElementKind } from "../../element/types.js";
import { KindMismatchError } from "../../errors.js";
import type { RulesFor } from "../../kind/types.js";
import { ValidationResultEnum } from "../../validation/types.js";
import type { ControlInit } from "../types.js";
import { ColorControl } from "./ColorControl.js";

// Only what a color input adds. What every kind shares is in FormControl.test.ts, and its rules in
// SpecificPatternValidations.test.ts.

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

type ColorRules = RulesFor<ElementKind.Color>;

const init: ControlInit<ElementKind.Color> = { kind: ElementKind.Color, name: "background" };

const noRules: ColorRules = {};

const emptySnapshot: InputSnapshot = {
  disabled: false,
  type: "color",
  value: "",
  badInput: false,
  checked: false,
  files: [],
};

const noElement = new ElementAdapter(emptySnapshot);

const handle: ElementHandle = { focus: () => {}, blur: () => {} };

// A color input always has a value: the browser gives black when nothing was chosen.
const blackElement = new ElementAdapter({ ...emptySnapshot, value: "#000000" }, handle);
const blueElement = new ElementAdapter({ ...emptySnapshot, value: "#1e90ff" }, handle);

describe("ColorControl", () => {
  it("is empty before any element is read, and there is nothing to check", () => {
    const control = new ColorControl(noElement, noRules, init);
    expect(control.controlValue).toBe("");
    expect(control.validationState.result).toBe(NotApplicable);
  });

  it("holds the color of the element, and the browser's black is not a change", () => {
    const control = new ColorControl(noElement, noRules, init).update(blackElement);
    expect(control).toMatchObject({ controlValue: "#000000", hasChanged: false });
    expect(control.update(blueElement)).toMatchObject({ controlValue: "#1e90ff", hasChanged: true });
  });

  it("setControlValue changes `value` with it in a new control", () => {
    const original = new ColorControl(noElement, noRules, init).update(blackElement);
    const changed = original.setControlValue("#1e90ff");
    expect(changed.data).toEqual({ controlValue: "#1e90ff", value: "#1e90ff", disabled: false });
    expect(original.controlValue).toBe("#000000");
  });

  it("checks that it is a color without any configuration, because setControlValue takes any text", () => {
    const control = new ColorControl(noElement, noRules, init).update(blueElement);
    expect(control.validationState.result).toBe(Valid);
    expect(control.setControlValue("blue").validationState).toMatchObject({
      result: Invalid,
      errorsState: { type: { type: "typeMismatch", result: Invalid } },
    });
  });

  it("does not validate a disabled field, but keeps its value", () => {
    const disabledElement = new ElementAdapter({ ...emptySnapshot, disabled: true, value: "blue" }, handle);
    const control = new ColorControl(noElement, noRules, init).update(disabledElement);
    expect(control.validationState.result).toBe(NotApplicable);
    expect(control.data).toEqual({ controlValue: "blue", value: "blue", disabled: true });
  });

  it("attributes: only the name and the type, because a color input has none of the text rules", () => {
    const rules: ColorRules = {
      required: { parameter: true },
      maxLength: { parameter: 7 },
      pattern: { parameter: "#.+" },
      type: { message: "Choose a color" },
    };
    expect(new ColorControl(noElement, rules, init).attributes).toEqual({ name: "background", type: "color" });
  });

  it("throws KindMismatchError when the element is a text input", () => {
    const textElement = new ElementAdapter({ ...emptySnapshot, type: "text" }, handle);
    expect(() => new ColorControl(noElement, noRules, init).update(textElement)).toThrow(KindMismatchError);
  });
});
