import { describe, expect, it, vi } from "vitest";
import { ElementAdapter, type ElementHandle } from "../../element/adapter.js";
import type { InputSnapshot } from "../../element/snapshots.js";
import { ElementKind } from "../../element/types.js";
import { KindMismatchError } from "../../errors.js";
import type { RulesFor } from "../../kind/types.js";
import { ValidationResultEnum } from "../../validation/types.js";
import type { ControlInit, CustomRule } from "../types.js";
import { EmailControl, TextControl, UrlControl } from "./TextControl.js";

// Only what each text kind adds. FormControl.test.ts already uses a text input for everything else, and the rules
// are in TextValidations.test.ts and SpecificPatternValidations.test.ts.

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

const emptySnapshot: InputSnapshot = {
  disabled: false,
  type: "text",
  value: "",
  badInput: false,
  checked: false,
  files: [],
};

const handle: ElementHandle = { focus: () => {}, blur: () => {} };

describe("TextControl", () => {
  describe.each([
    { kind: ElementKind.Search, type: "search" },
    { kind: ElementKind.Password, type: "password" },
    { kind: ElementKind.Hidden, type: "hidden" },
    { kind: ElementKind.Tel, type: "tel" },
  ] as const)("$type", ({ kind, type }) => {
    const noElement = new ElementAdapter({ ...emptySnapshot, type });
    const element = new ElementAdapter({ ...emptySnapshot, type, value: "ada" }, handle);

    it("works like a text input, with any text and no `type` check", () => {
      const control = new TextControl(noElement, {}, { kind, name: "field" }).update(element);
      expect(control.controlValue).toBe("ada");
      expect(control.validationState).toEqual({ result: NotApplicable, errorsState: {}, customErrors: {} });
    });

    it("validates the text rules", () => {
      const control = new TextControl(noElement, { minLength: { parameter: 4 } }, { kind, name: "field" });
      expect(control.update(element).validationState.result).toBe(Invalid);
      expect(control.update(element).setControlValue("grace").validationState.result).toBe(Valid);
    });

    it("attributes: its own type", () => {
      const control = new TextControl(noElement, { required: { parameter: true } }, { kind, name: "field" });
      expect(control.attributes).toEqual({ name: "field", type, required: true });
    });

    it("throws KindMismatchError when the element is a text input", () => {
      const textElement = new ElementAdapter(emptySnapshot, handle);
      const control = new TextControl(noElement, {}, { kind, name: "field" });
      expect(() => control.update(textElement)).toThrow(KindMismatchError);
    });
  });
});

describe("EmailControl", () => {
  const init: ControlInit<ElementKind.Email> = { kind: ElementKind.Email, name: "email" };

  const noRules: RulesFor<ElementKind.Email> = {};

  const emptyEmailSnapshot: InputSnapshot = { ...emptySnapshot, type: "email" };

  const noElement = new ElementAdapter(emptyEmailSnapshot);
  const emptyElement = new ElementAdapter(emptyEmailSnapshot, handle);
  const adaElement = new ElementAdapter({ ...emptyEmailSnapshot, value: "ada@example.com" }, handle);
  const incompleteElement = new ElementAdapter({ ...emptyEmailSnapshot, value: "ada@" }, handle);

  it("checks that it is an email without any configuration, but not when it is empty", () => {
    const control = new EmailControl(noElement, noRules, init);
    expect(control.update(emptyElement).validationState.result).toBe(NotApplicable);
    expect(control.update(adaElement).validationState.result).toBe(Valid);
    expect(control.update(incompleteElement).validationState).toMatchObject({
      result: Invalid,
      errorsState: { type: { type: "typeMismatch", result: Invalid } },
    });
  });

  it("keeps a text that is not an email as its value, so the user can finish it", () => {
    const control = new EmailControl(noElement, noRules, init).update(incompleteElement);
    expect(control.data).toEqual({ controlValue: "ada@", value: "ada@", disabled: false });
  });

  it("validates a value given to setControlValue like one that the user typed", () => {
    const control = new EmailControl(noElement, noRules, init).update(adaElement);
    expect(control.setControlValue("ada@").validationState.result).toBe(Invalid);
  });

  it("does not validate a disabled field, but keeps its value", () => {
    const disabledElement = new ElementAdapter({ ...incompleteElement.snapshot, disabled: true }, handle);
    const control = new EmailControl(noElement, noRules, init).update(disabledElement);
    expect(control.validationState.result).toBe(NotApplicable);
    expect(control.data).toEqual({ controlValue: "ada@", value: "ada@", disabled: true });
  });

  it("runs the custom rules together with its own check", () => {
    const validate = vi.fn<CustomRule<ElementKind.Email>["validate"]>(() => Invalid);
    const customRules = [{ name: "companyEmail", validate, message: "Use your company email" }];
    const control = new EmailControl(noElement, noRules, { ...init, customRules }).update(adaElement);
    expect(control.validationState).toMatchObject({
      result: Invalid,
      errorsState: { type: { result: Valid } },
      customErrors: { companyEmail: { type: "customError", result: Invalid, message: "Use your company email" } },
    });
    expect(validate).toHaveBeenCalledWith({
      controlValue: "ada@example.com",
      value: "ada@example.com",
      disabled: false,
    });
  });

  it("attributes: the text rules, and the type of the input even when the type rule has a message", () => {
    const rules: RulesFor<ElementKind.Email> = {
      required: { parameter: true },
      maxLength: { parameter: 50 },
      pattern: { parameter: ".+@example\\.com" },
      type: { message: "Write an email" },
    };
    expect(new EmailControl(noElement, rules, init).attributes).toEqual({
      name: "email",
      type: "email",
      required: true,
      maxLength: 50,
      pattern: ".+@example\\.com",
    });
  });

  it("throws KindMismatchError when the element is a text input", () => {
    const textElement = new ElementAdapter(emptySnapshot, handle);
    expect(() => new EmailControl(noElement, noRules, init).update(textElement)).toThrow(KindMismatchError);
  });
});

describe("UrlControl", () => {
  const init: ControlInit<ElementKind.Url> = { kind: ElementKind.Url, name: "website" };

  const noRules: RulesFor<ElementKind.Url> = {};

  const emptyUrlSnapshot: InputSnapshot = { ...emptySnapshot, type: "url" };

  const noElement = new ElementAdapter(emptyUrlSnapshot);
  const emptyElement = new ElementAdapter(emptyUrlSnapshot, handle);
  const siteElement = new ElementAdapter({ ...emptyUrlSnapshot, value: "https://example.com" }, handle);
  const incompleteElement = new ElementAdapter({ ...emptyUrlSnapshot, value: "example.com" }, handle);

  it("checks that it is a URL without any configuration, but not when it is empty", () => {
    const control = new UrlControl(noElement, noRules, init);
    expect(control.update(emptyElement).validationState.result).toBe(NotApplicable);
    expect(control.update(siteElement).validationState.result).toBe(Valid);
    expect(control.update(incompleteElement).validationState).toMatchObject({
      result: Invalid,
      errorsState: { type: { type: "typeMismatch", result: Invalid } },
    });
  });

  it("keeps the text as it was written, without completing or normalizing it", () => {
    const control = new UrlControl(noElement, noRules, init).update(siteElement);
    expect(control.data).toEqual({
      controlValue: "https://example.com",
      value: "https://example.com",
      disabled: false,
    });
  });

  it("does not validate a disabled field, but keeps its value", () => {
    const disabledElement = new ElementAdapter({ ...incompleteElement.snapshot, disabled: true }, handle);
    const control = new UrlControl(noElement, noRules, init).update(disabledElement);
    expect(control.validationState.result).toBe(NotApplicable);
    expect(control.data).toEqual({ controlValue: "example.com", value: "example.com", disabled: true });
  });

  it("attributes: its type and the text rules", () => {
    const rules: RulesFor<ElementKind.Url> = { pattern: { parameter: "https://.+" }, type: { message: "Write a URL" } };
    expect(new UrlControl(noElement, rules, init).attributes).toEqual({
      name: "website",
      type: "url",
      pattern: "https://.+",
    });
  });

  it("throws KindMismatchError when the element is an email input", () => {
    const emailElement = new ElementAdapter({ ...emptySnapshot, type: "email" }, handle);
    expect(() => new UrlControl(noElement, noRules, init).update(emailElement)).toThrow(KindMismatchError);
  });
});
