import { describe, expect, it, vi } from "vitest";
import { ElementAdapter, type ElementHandle } from "../element/adapter";
import type { InputSnapshot } from "../element/snapshots";
import { ElementKind } from "../element/types";
import { KindMismatchError } from "../errors";
import type { RulesFor } from "../kind/types";
import { ValidationResultEnum } from "../validation/types";
import { TextControl } from "./kinds/TextControl";
import type { ControlCustomRule, ControlInit } from "./types";

// What every kind shares, specified with a text control. What each kind adds has its own tests.

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

type TextRules = RulesFor<ElementKind.Text>;
type TextCustomRule = ControlCustomRule<ElementKind.Text>;

// The arguments of the constructor

const init: ControlInit<ElementKind.Text> = {
  kind: ElementKind.Text,
  name: "nickname",
  customRules: [],
};

const noRules: TextRules = {};

const emptySnapshot: InputSnapshot = {
  disabled: false,
  type: "text",
  value: "",
  badInput: false,
  checked: false,
  files: [],
};

/** What the control holds before the framework reads any element: an empty snapshot and no handle. */
const noElement = new ElementAdapter(emptySnapshot);

// The elements that the framework reads

const handle: ElementHandle = { focus: () => {}, blur: () => {} };

const emptyElement = new ElementAdapter(emptySnapshot, handle);
const adaElement = new ElementAdapter(
  { ...emptySnapshot, value: "ada" },
  handle,
);
const graceElement = new ElementAdapter(
  { ...emptySnapshot, value: "grace" },
  handle,
);
const adminElement = new ElementAdapter(
  { ...emptySnapshot, value: "admin" },
  handle,
);
const disabledElement = new ElementAdapter(
  { ...emptySnapshot, disabled: true },
  handle,
);

describe("FormControl", () => {
  it("starts empty, unchanged, untouched, not focused and enabled", () => {
    expect(new TextControl(noElement, noRules, init)).toMatchObject({
      name: "nickname",
      kind: ElementKind.Text,
      value: "",
      initialValue: "",
      hasChanged: false,
      isTouched: false,
      isFocused: false,
      isDisabled: false,
    });
  });

  describe("update: the framework read the element", () => {
    it("takes the element's value in a new control, and leaves the original as it was", () => {
      const original = new TextControl(noElement, noRules, init).update(
        adaElement,
      );
      const updated = original.update(graceElement);
      expect(updated).not.toBe(original);
      expect(updated.value).toBe("grace");
      expect(original.value).toBe("ada");
    });

    it("takes the first element's value as the initial value, and later ones as changes", () => {
      const first = new TextControl(noElement, noRules, init).update(
        adaElement,
      );
      expect(first).toMatchObject({ initialValue: "ada", hasChanged: false });

      const second = first.update(graceElement);
      expect(second).toMatchObject({ initialValue: "ada", hasChanged: true });
    });

    it("returns the same control when the element has not changed", () => {
      const control = new TextControl(noElement, noRules, init).update(
        adaElement,
      );
      const sameState = new ElementAdapter(
        { ...emptySnapshot, value: "ada" },
        handle,
      );
      expect(control.update(sameState)).toBe(control);
    });

    it("disables the field when the element is disabled, and keeps its value", () => {
      const disabledAdaElement = new ElementAdapter(
        { ...emptySnapshot, value: "ada", disabled: true },
        handle,
      );
      const control = new TextControl(noElement, noRules, init).update(
        adaElement,
      );
      const updated = control.update(disabledAdaElement);
      expect(updated).toMatchObject({ value: "ada", isDisabled: true });
      expect(control.isDisabled).toBe(false);
    });

    it("keeps whether the field is touched and focused", () => {
      const control = new TextControl(noElement, noRules, init)
        .update(emptyElement)
        .markTouched()
        .markFocused();
      expect(control.update(adaElement)).toMatchObject({
        isTouched: true,
        isFocused: true,
      });
    });

    it("throws KindMismatchError when the element is of another kind", () => {
      const emailElement = new ElementAdapter(
        { ...emptySnapshot, type: "email" },
        handle,
      );
      const update = () =>
        new TextControl(noElement, noRules, init).update(emailElement);
      expect(update).toThrow(KindMismatchError);
      expect(update).toThrow(
        expect.objectContaining({
          field: "nickname",
          kind: ElementKind.Text,
          received: 'type="email"',
        }),
      );
    });
  });

  describe("removeElement: the element was unmounted", () => {
    it("keeps the value, but there is no element to focus", () => {
      const control = new TextControl(noElement, noRules, init)
        .update(adaElement)
        .removeElement();
      expect(control.value).toBe("ada");
      expect(control.focusElement()).toBe(false);
    });

    it("returns the same control when there was no element", () => {
      const control = new TextControl(noElement, noRules, init);
      expect(control.removeElement()).toBe(control);
    });

    it("can focus the new element when the field is mounted again with the same value", () => {
      const focus = vi.fn<ElementHandle["focus"]>();
      const newElement = new ElementAdapter(
        { ...emptySnapshot, value: "ada" },
        { ...handle, focus },
      );
      const control = new TextControl(noElement, noRules, init)
        .update(adaElement)
        .removeElement()
        .update(newElement);
      expect(control.focusElement()).toBe(true);
      expect(focus).toHaveBeenCalledOnce();
    });
  });

  describe("setValue", () => {
    it("changes the value in a new control, but not the initial value", () => {
      const original = new TextControl(noElement, noRules, init).update(
        adaElement,
      );
      const changed = original.setValue("grace");
      expect(changed).toMatchObject({
        value: "grace",
        initialValue: "ada",
        hasChanged: true,
      });
      expect(original).toMatchObject({ value: "ada", hasChanged: false });
    });

    it("returns the same control when the value is the same", () => {
      const control = new TextControl(noElement, noRules, init).update(
        adaElement,
      );
      expect(control.setValue("ada")).toBe(control);
    });

    it("is not a change any more when the value goes back to the initial one", () => {
      const control = new TextControl(noElement, noRules, init)
        .update(adaElement)
        .setValue("grace")
        .setValue("ada");
      expect(control.hasChanged).toBe(false);
    });

    it("is still a change when it was called before the element was read", () => {
      const control = new TextControl(noElement, noRules, init)
        .setValue("ada")
        .update(adaElement);
      expect(control).toMatchObject({
        value: "ada",
        initialValue: "",
        hasChanged: true,
      });
    });
  });

  describe("patchValue: new value and initial value", () => {
    it("changes both in a new control, so it is not a change", () => {
      const original = new TextControl(noElement, noRules, init).update(
        adaElement,
      );
      expect(original.patchValue("grace")).toMatchObject({
        value: "grace",
        initialValue: "grace",
        hasChanged: false,
      });
      expect(original).toMatchObject({ value: "ada", initialValue: "ada" });
    });

    it("also replaces what the user typed", () => {
      const control = new TextControl(noElement, noRules, init)
        .update(adaElement)
        .setValue("typed by the user")
        .patchValue("grace");
      expect(control).toMatchObject({
        value: "grace",
        initialValue: "grace",
        hasChanged: false,
      });
    });

    it("keeps its initial value when the first element is read", () => {
      const control = new TextControl(noElement, noRules, init)
        .patchValue("ada")
        .update(graceElement);
      expect(control).toMatchObject({
        value: "grace",
        initialValue: "ada",
        hasChanged: true,
      });
    });

    it("returns the same control when both are the same", () => {
      const control = new TextControl(noElement, noRules, init).update(
        adaElement,
      );
      expect(control.patchValue("ada")).toBe(control);
    });
  });

  describe("setInitialValue", () => {
    it("changes the initial value in a new control, but not the value", () => {
      const original = new TextControl(noElement, noRules, init).update(
        adaElement,
      );
      expect(original.setInitialValue("grace")).toMatchObject({
        value: "ada",
        initialValue: "grace",
        hasChanged: true,
      });
      expect(original).toMatchObject({ initialValue: "ada", hasChanged: false });
    });

    it("is not a change any more when it is set to the current value", () => {
      const control = new TextControl(noElement, noRules, init)
        .update(adaElement)
        .setValue("grace")
        .setInitialValue("grace");
      expect(control).toMatchObject({
        value: "grace",
        initialValue: "grace",
        hasChanged: false,
      });
    });

    it("is not replaced when the first element is read", () => {
      const control = new TextControl(noElement, noRules, init)
        .setInitialValue("ada")
        .update(graceElement);
      expect(control).toMatchObject({
        value: "grace",
        initialValue: "ada",
        hasChanged: true,
      });
    });

    it("returns the same control when the initial value is the same", () => {
      const control = new TextControl(noElement, noRules, init).update(
        adaElement,
      );
      expect(control.setInitialValue("ada")).toBe(control);
    });
  });

  describe("reset", () => {
    it("restores the initial value and clears isTouched, but the field stays focused", () => {
      const control = new TextControl(noElement, noRules, init)
        .update(adaElement)
        .setValue("grace")
        .markTouched()
        .markFocused()
        .reset();
      expect(control).toMatchObject({
        value: "ada",
        hasChanged: false,
        isTouched: false,
        isFocused: true,
      });
    });

    it("restores the value given to patchValue", () => {
      const control = new TextControl(noElement, noRules, init)
        .update(adaElement)
        .patchValue("grace")
        .setValue("alan")
        .reset();
      expect(control.value).toBe("grace");
    });

    it("restores the value given to setInitialValue", () => {
      const control = new TextControl(noElement, noRules, init)
        .update(adaElement)
        .setInitialValue("grace")
        .reset();
      expect(control.value).toBe("grace");
    });

    it("returns the same control when there is nothing to reset", () => {
      const control = new TextControl(noElement, noRules, init).update(
        adaElement,
      );
      expect(control.reset()).toBe(control);
    });
  });

  describe("focus and touch", () => {
    it("markFocused: focused, but not touched yet", () => {
      const control = new TextControl(noElement, noRules, init)
        .update(emptyElement)
        .markFocused();
      expect(control).toMatchObject({ isFocused: true, isTouched: false });
    });

    it("markBlurred: not focused any more, and touched", () => {
      const control = new TextControl(noElement, noRules, init)
        .update(emptyElement)
        .markFocused()
        .markBlurred();
      expect(control).toMatchObject({ isFocused: false, isTouched: true });
    });

    it("markTouched: touched, without changing the focus", () => {
      const control = new TextControl(noElement, noRules, init)
        .update(emptyElement)
        .markTouched();
      expect(control).toMatchObject({ isFocused: false, isTouched: true });

      const focused = new TextControl(noElement, noRules, init)
        .update(emptyElement)
        .markFocused()
        .markTouched();
      expect(focused).toMatchObject({ isFocused: true, isTouched: true });
    });

    it("return the same control when nothing changes", () => {
      const focused = new TextControl(noElement, noRules, init)
        .update(emptyElement)
        .markFocused();
      expect(focused.markFocused()).toBe(focused);

      const touched = new TextControl(noElement, noRules, init)
        .update(emptyElement)
        .markTouched();
      expect(touched.markTouched()).toBe(touched);
      expect(touched.markBlurred()).toBe(touched);
    });

    it("are kept when the value changes", () => {
      const control = new TextControl(noElement, noRules, init)
        .update(emptyElement)
        .markTouched()
        .markFocused();
      expect(control.setValue("ada")).toMatchObject({
        isTouched: true,
        isFocused: true,
      });
    });
  });

  describe("focusElement", () => {
    it("focuses the element with the given options, and returns true", () => {
      const focus = vi.fn<ElementHandle["focus"]>();
      const element = new ElementAdapter(emptySnapshot, { ...handle, focus });
      const control = new TextControl(noElement, noRules, init).update(element);
      expect(control.focusElement({ preventScroll: true })).toBe(true);
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    });

    it("does not change isFocused: the framework reports that with markFocused", () => {
      const control = new TextControl(noElement, noRules, init).update(
        emptyElement,
      );
      control.focusElement();
      expect(control.isFocused).toBe(false);
    });

    it("returns false when no element was given yet", () => {
      expect(new TextControl(noElement, noRules, init).focusElement()).toBe(
        false,
      );
    });
  });

  describe("validationState", () => {
    /** Fails when the value is "admin". */
    const notAdmin: TextCustomRule = {
      name: "notAdmin",
      validate: (value) => (value === "admin" ? Invalid : Valid),
      message: "That name is reserved",
    };

    it("validates the value with the rules of its kind", () => {
      const rules: TextRules = {
        minLength: { parameter: 3, message: "Too short" },
      };
      const alElement = new ElementAdapter(
        { ...emptySnapshot, value: "al" },
        handle,
      );
      const control = new TextControl(noElement, rules, init);
      expect(control.update(alElement).validationState).toEqual({
        result: Invalid,
        errorsState: {
          minLength: {
            type: "tooShort",
            result: Invalid,
            message: "Too short",
          },
        },
        customErrors: {},
      });
      expect(control.update(adaElement).validationState.result).toBe(Valid);
    });

    it("reports each custom rule by its name", () => {
      const control = new TextControl(noElement, noRules, {
        ...init,
        customRules: [notAdmin],
      }).update(adminElement);
      expect(control.validationState).toEqual({
        result: Invalid,
        errorsState: {},
        customErrors: {
          notAdmin: {
            type: "customError",
            result: Invalid,
            message: "That name is reserved",
          },
        },
      });
    });

    it.each([
      { name: "only a rule fails", value: "al", expected: Invalid },
      { name: "only a custom rule fails", value: "admin", expected: Invalid },
      { name: "everything passes", value: "ada", expected: Valid },
    ])(
      "combines rules and custom rules: $expected when $name",
      ({ value, expected }) => {
        const rules: TextRules = { minLength: { parameter: 3 } };
        const element = new ElementAdapter({ ...emptySnapshot, value }, handle);
        const control = new TextControl(noElement, rules, {
          ...init,
          customRules: [notAdmin],
        }).update(element);
        expect(control.validationState.result).toBe(expected);
      },
    );

    it("runs the custom rules even when the field is empty", () => {
      const validate = vi.fn<TextCustomRule["validate"]>(() => Invalid);
      const customRules = [{ name: "custom", validate }];
      const control = new TextControl(noElement, noRules, {
        ...init,
        customRules,
      }).update(emptyElement);
      expect(control.validationState.result).toBe(Invalid);
      expect(validate).toHaveBeenCalledWith("", {});
    });

    it("does not validate a disabled field, and does not run its custom rules", () => {
      const validate = vi.fn<TextCustomRule["validate"]>(() => Invalid);
      const rules: TextRules = { required: { parameter: true } };
      const customRules = [{ name: "custom", validate }];
      const control = new TextControl(noElement, rules, {
        ...init,
        customRules,
      }).update(disabledElement);
      expect(control.validationState.result).toBe(NotApplicable);
      expect(control.validationState.customErrors.custom?.result).toBe(
        NotApplicable,
      );
      expect(validate).not.toHaveBeenCalled();
    });
  });

  describe("withDependencies: the other fields' values changed", () => {
    /** Fails when the nickname is the same as the email. */
    const notTheEmail: TextCustomRule = {
      name: "notTheEmail",
      validate: (value, { email }) => (value === email ? Invalid : Valid),
    };

    it("gives the values to the custom rules", () => {
      const control = new TextControl(noElement, noRules, {
        ...init,
        customRules: [notTheEmail],
      }).update(adaElement);
      expect(control.validationState.result).toBe(Valid);
      expect(
        control.withDependencies({ email: "ada" }).validationState.result,
      ).toBe(Invalid);
    });

    it("returns the same control when the values are the same", () => {
      const control = new TextControl(noElement, noRules, {
        ...init,
        customRules: [notTheEmail],
      }).withDependencies({
        email: "ada",
      });
      expect(control.withDependencies({ email: "ada" })).toBe(control);
      expect(control.withDependencies({ email: "grace" })).not.toBe(control);
    });

    it("returns the same control when it has no custom rules", () => {
      const control = new TextControl(noElement, noRules, init).update(
        emptyElement,
      );
      expect(control.withDependencies({ email: "ada" })).toBe(control);
    });
  });

  it("attributes: the name, the type and the rules as plain data, without messages", () => {
    const rules: TextRules = {
      required: { parameter: true, message: "Tell us your nickname" },
      minLength: { parameter: 3 },
      maxLength: { parameter: 20 },
      pattern: { parameter: "[a-z]+" },
    };
    expect(new TextControl(noElement, rules, init).attributes).toEqual({
      name: "nickname",
      type: "text",
      required: true,
      minLength: 3,
      maxLength: 20,
      pattern: "[a-z]+",
    });
  });
});
