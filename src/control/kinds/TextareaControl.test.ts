import { describe, expect, it } from "vitest";
import { ElementAdapter, type ElementHandle } from "../../element/adapter.js";
import type { TextareaSnapshot } from "../../element/snapshots.js";
import { ElementKind } from "../../element/types.js";
import type { RulesFor } from "../../kind/types.js";
import { ValidationResultEnum } from "../../validation/types.js";
import type { ControlInit } from "../types.js";
import { TextareaControl } from "./TextareaControl.js";

// Only what a textarea adds. What every kind shares is in FormControl.test.ts, and its rules in TextValidations.test.ts.

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

type TextareaRules = RulesFor<ElementKind.Textarea>;

const init: ControlInit<ElementKind.Textarea> = { kind: ElementKind.Textarea, name: "comments" };

const noRules: TextareaRules = {};
const atLeast5: TextareaRules = { minLength: { parameter: 5, message: "Write more" } };

const emptySnapshot: TextareaSnapshot = { disabled: false, value: "" };

const noElement = new ElementAdapter(emptySnapshot);

const handle: ElementHandle = { focus: () => {}, blur: () => {} };

const shortElement = new ElementAdapter({ ...emptySnapshot, value: "a\nb" }, handle);
const disabledShortElement = new ElementAdapter({ ...emptySnapshot, disabled: true, value: "a\nb" }, handle);

describe("TextareaControl", () => {
  it("is empty before any element is read", () => {
    expect(new TextareaControl(noElement, noRules, init).controlValue).toBe("");
  });

  it("holds the text of the element, line breaks included", () => {
    const control = new TextareaControl(noElement, noRules, init).update(shortElement);
    expect(control.data).toEqual({ controlValue: "a\nb", value: "a\nb", disabled: false });
  });

  it("setControlValue changes `value` with it in a new control", () => {
    const original = new TextareaControl(noElement, noRules, init).update(shortElement);
    const changed = original.setControlValue("hello");
    expect(changed.data).toEqual({ controlValue: "hello", value: "hello", disabled: false });
    expect(changed.hasChanged).toBe(true);
    expect(original.controlValue).toBe("a\nb");
  });

  it("validates the text rules", () => {
    const control = new TextareaControl(noElement, atLeast5, init).update(shortElement);
    expect(control.validationState).toMatchObject({
      result: Invalid,
      errorsState: { minLength: { type: "tooShort", result: Invalid, message: "Write more" } },
    });
    expect(control.setControlValue("hello").validationState.result).toBe(Valid);
  });

  it("does not validate a disabled field, but keeps its value", () => {
    const control = new TextareaControl(noElement, atLeast5, init).update(disabledShortElement);
    expect(control.validationState.result).toBe(NotApplicable);
    expect(control.data).toEqual({ controlValue: "a\nb", value: "a\nb", disabled: true });
  });

  it("attributes: without a type, and without `pattern`, which a textarea does not have", () => {
    const rules: TextareaRules = {
      required: { parameter: true },
      minLength: { parameter: 5 },
      maxLength: { parameter: 200 },
      pattern: { parameter: "[a-z]+" },
    };
    expect(new TextareaControl(noElement, rules, init).attributes).toEqual({
      name: "comments",
      required: true,
      minLength: 5,
      maxLength: 200,
    });
  });
});
