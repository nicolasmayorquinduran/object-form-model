import { describe, expect, it, vi } from "vitest";
import { ElementAdapter, type ElementHandle } from "../element/adapter.js";
import type { InputSnapshot } from "../element/snapshots.js";
import { ElementKind } from "../element/types.js";
import { DuplicateKeyError, KindMismatchError } from "../errors.js";
import { ValidationResultEnum } from "../validation/types.js";
import { FormArrayControl } from "./FormArrayControl.js";
import type { ArrayControlInit, ArrayCustomRule } from "./types.js";

// What an array field adds: a list of items, each with its own control. What one control does is in FormControl.test.ts
// and in the tests of each kind.

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

// A list of emails: the app adds and removes its items

const emails: ArrayControlInit<ElementKind.Email> = {
  kind: ElementKind.Email,
  name: "emails",
  rules: {},
  arrayRules: {},
};

const work = { key: "work", controlValue: "ada@work.com" };
const home = { key: "home", controlValue: "ada@home.com" };

// A list of checkboxes: its items are added when their elements are read

const colors: ArrayControlInit<ElementKind.Checkbox> = {
  kind: ElementKind.Checkbox,
  name: "colors",
  rules: {},
  arrayRules: {},
};

const twoOrMore = { minLength: { parameter: 2, message: "Choose two or more" } };

// The elements that the framework reads

const emptySnapshot: InputSnapshot = {
  disabled: false,
  type: "email",
  value: "",
  badInput: false,
  checked: false,
  files: [],
};

const handle: ElementHandle = { focus: () => {}, blur: () => {} };

const emptyEmail = new ElementAdapter(emptySnapshot, handle);
const workEmail = new ElementAdapter({ ...emptySnapshot, value: "ada@work.com" }, handle);
const homeEmail = new ElementAdapter({ ...emptySnapshot, value: "ada@home.com" }, handle);
const incompleteEmail = new ElementAdapter({ ...emptySnapshot, value: "ada@" }, handle);
const disabledWorkEmail = new ElementAdapter({ ...workEmail.snapshot, disabled: true }, handle);
const disabledIncompleteEmail = new ElementAdapter({ ...incompleteEmail.snapshot, disabled: true }, handle);

const unchecked = new ElementAdapter({ ...emptySnapshot, type: "checkbox", value: "on" }, handle);
const checked = new ElementAdapter({ ...unchecked.snapshot, checked: true }, handle);
const disabledChecked = new ElementAdapter({ ...checked.snapshot, disabled: true }, handle);

describe("FormArrayControl", () => {
  it("starts without items", () => {
    const control = new FormArrayControl([], emails);
    expect(control).toMatchObject({ name: "emails", kind: ElementKind.Email, items: [] });
    expect(control.data).toEqual({ controlValue: [], items: [], disabled: false });
    expect(control.initialControlValue).toEqual([]);
    expect(control).toMatchObject({ hasChanged: false, isTouched: false, isFocused: false, isDisabled: false });
  });

  describe("data", () => {
    it("has the key and the value of each item, and in `items` its element's properties too", () => {
      const control = new FormArrayControl([], colors).update("red", checked).update("green", unchecked);
      expect(control.data).toEqual({
        controlValue: [
          { key: "red", controlValue: true },
          { key: "green", controlValue: false },
        ],
        items: [
          { key: "red", controlValue: true, checked: true, value: "on", disabled: false },
          { key: "green", controlValue: false, checked: false, value: "on", disabled: false },
        ],
        disabled: false,
      });
    });
  });

  describe("addItem", () => {
    it("adds an item at the end, in a new control", () => {
      const original = new FormArrayControl([], emails).addItem("work", "ada@work.com");
      const changed = original.addItem("home", "ada@home.com");
      expect(changed.controlValue).toEqual([work, home]);
      expect(changed.items[0]?.control).toBe(original.items[0]?.control);
      expect(original.controlValue).toEqual([work]);
    });

    it.each([
      { kind: ElementKind.Email, empty: "" },
      { kind: ElementKind.Number, empty: NaN },
      { kind: ElementKind.Checkbox, empty: false },
      { kind: ElementKind.File, empty: [] },
      { kind: ElementKind.Select, empty: "" },
      { kind: ElementKind.SelectMultiple, empty: [] },
      { kind: ElementKind.Textarea, empty: "" },
    ] as const)("without a value, an item of kind $kind starts empty", ({ kind, empty }) => {
      const control = new FormArrayControl([], { kind, name: "list", rules: {}, arrayRules: {} }).addItem(1);
      expect(control.controlValue).toEqual([{ key: 1, controlValue: empty }]);
    });

    it("is a change, even when the item is empty", () => {
      const control = new FormArrayControl([], emails).addItem("work");
      expect(control).toMatchObject({ initialControlValue: [], hasChanged: true });
      expect(control.update("work", emptyEmail).hasChanged).toBe(true);
      expect(control.removeItem("work").hasChanged).toBe(false);
    });

    it("throws DuplicateKeyError when another item has that key", () => {
      const control = new FormArrayControl([], emails).addItem("work");
      expect(() => control.addItem("work")).toThrow(DuplicateKeyError);
      expect(() => control.addItem("work")).toThrow(expect.objectContaining({ field: "emails", key: "work" }));
    });
  });

  describe("removeItem", () => {
    it("removes only that item, in a new control", () => {
      const original = new FormArrayControl([], emails).patchControlValue([work, home]);
      const changed = original.removeItem("work");
      expect(changed.controlValue).toEqual([home]);
      expect(changed.hasChanged).toBe(true);
      expect(changed.items[0]?.control).toBe(original.items[1]?.control);
      expect(original.controlValue).toEqual([work, home]);
    });
  });

  describe("update", () => {
    it("changes only that item, in a new control", () => {
      const original = new FormArrayControl([], emails).update("work", workEmail).update("home", emptyEmail);
      const changed = original.update("home", homeEmail);
      expect(changed.controlValue).toEqual([work, home]);
      expect(changed.hasChanged).toBe(true);
      expect(changed.items[0]?.control).toBe(original.items[0]?.control);
      expect(original.controlValue).toEqual([work, { key: "home", controlValue: "" }]);
    });

    it("adds an item when its key is new, and it is not a change: that is how a list of checkboxes is read", () => {
      const control = new FormArrayControl([], colors).update("red", checked).update("green", unchecked);
      expect(control.initialControlValue).toEqual([
        { key: "red", controlValue: true },
        { key: "green", controlValue: false },
      ]);
      expect(control.hasChanged).toBe(false);
      expect(control.update("green", checked).hasChanged).toBe(true);
    });

    it.each(["patchControlValue", "setInitialControlValue"] as const)(
      "a new key is a change after %s, which already said what the initial list is",
      (method) => {
        const control = new FormArrayControl([], emails)[method]([]).update("work", workEmail);
        expect(control).toMatchObject({ controlValue: [work], initialControlValue: [], hasChanged: true });
      },
    );

    it("returns the same control when the element has not changed", () => {
      const control = new FormArrayControl([], emails).update("work", workEmail);
      expect(control.update("work", new ElementAdapter({ ...workEmail.snapshot }, handle))).toBe(control);
    });

    it("throws KindMismatchError when the element is of another kind", () => {
      expect(() => new FormArrayControl([], emails).update("work", unchecked)).toThrow(KindMismatchError);
    });
  });

  it("removeElement keeps the item and its value, but there is no element to focus", () => {
    const control = new FormArrayControl([], emails).update("work", workEmail).removeElement("work");
    expect(control.controlValue).toEqual([work]);
    expect(control.focusElement("work")).toBe(false);
  });

  it("returns the same control when no item has the key", () => {
    const control = new FormArrayControl([], emails).update("work", workEmail);
    expect(control.removeItem("other")).toBe(control);
    expect(control.removeElement("other")).toBe(control);
    expect(control.markFocused("other")).toBe(control);
    expect(control.markBlurred("other")).toBe(control);
    expect(control.markTouched("other")).toBe(control);
  });

  describe("setControlValue", () => {
    it("replaces the whole list: it adds, removes and changes items, but not the initial value", () => {
      const original = new FormArrayControl([], emails).patchControlValue([work, home]);
      const changed = original.setControlValue([
        { key: "home", controlValue: "ada@new-home.com" },
        { key: "school", controlValue: "ada@school.com" },
      ]);
      expect(changed.controlValue).toEqual([
        { key: "home", controlValue: "ada@new-home.com" },
        { key: "school", controlValue: "ada@school.com" },
      ]);
      expect(changed).toMatchObject({ initialControlValue: [work, home], hasChanged: true });
      expect(original.controlValue).toEqual([work, home]);
    });

    it("the order of the items is part of the value, and they keep their state when they move", () => {
      const original = new FormArrayControl([], emails).patchControlValue([work, home]).markTouched("home");
      const moved = original.setControlValue([home, work]);
      expect(moved.controlValue).toEqual([home, work]);
      expect(moved.hasChanged).toBe(true);
      expect(moved.items.map(({ key, control }) => ({ key, isTouched: control.isTouched }))).toEqual([
        { key: "home", isTouched: true },
        { key: "work", isTouched: false },
      ]);
      expect(moved.setControlValue([work, home]).hasChanged).toBe(false);
    });

    it("returns the same control when the list is equal", () => {
      const control = new FormArrayControl([], emails).patchControlValue([work, home]);
      expect(control.setControlValue([{ ...work }, { ...home }])).toBe(control);
    });
  });

  it("patchControlValue replaces the list and the initial value, so nothing has changed, items included", () => {
    const control = new FormArrayControl([], emails)
      .update("work", emptyEmail)
      .update("work", incompleteEmail)
      .patchControlValue([work, home]);
    expect(control).toMatchObject({
      controlValue: [work, home],
      initialControlValue: [work, home],
      hasChanged: false,
    });
    expect(control.items.map((item) => item.control.hasChanged)).toEqual([false, false]);
    expect(control.update("work", workEmail).update("home", homeEmail).hasChanged).toBe(false);
  });

  it("setInitialControlValue changes only the initial value", () => {
    const original = new FormArrayControl([], emails).addItem("work", "ada@work.com");
    const control = original.setInitialControlValue([home]);
    expect(control).toMatchObject({ controlValue: [work], initialControlValue: [home], hasChanged: true });
    expect(original.setInitialControlValue([work]).hasChanged).toBe(false);
  });

  it.each(["setControlValue", "patchControlValue", "setInitialControlValue"] as const)(
    "%s throws DuplicateKeyError when two items have the same key",
    (method) => {
      const control = new FormArrayControl([], emails);
      expect(() => control[method]([work, { ...home, key: "work" }])).toThrow(DuplicateKeyError);
    },
  );

  it.each([
    { method: "setControlValue", property: "controlValue" },
    { method: "patchControlValue", property: "initialControlValue" },
    { method: "setInitialControlValue", property: "initialControlValue" },
  ] as const)("$method keeps its own list: changing the given one later does nothing", ({ method, property }) => {
    const list = [work];
    const control = new FormArrayControl([], emails)[method](list);
    list.push(home);
    expect(control[property]).toEqual([work]);
  });

  it("compares files by instance, so the same file read in a new list is not a change", () => {
    const photo = new File(["a photo"], "photo.png", { type: "image/png" });
    const photoElement = new ElementAdapter({ ...emptySnapshot, type: "file", files: [photo] }, handle);
    const control = new FormArrayControl([], {
      kind: ElementKind.File,
      name: "attachments",
      rules: {},
      arrayRules: {},
    }).patchControlValue([{ key: 1, controlValue: [photo] }]);
    expect(control.update(1, photoElement).hasChanged).toBe(false);
  });

  it("reset restores the initial list: removed items, order, values and touched state", () => {
    const control = new FormArrayControl([], emails)
      .patchControlValue([work, home])
      .removeItem("work")
      .addItem("school", "ada@school.com")
      .setControlValue([{ key: "home", controlValue: "changed" }])
      .markTouched()
      .reset();
    expect(control).toMatchObject({ controlValue: [work, home], hasChanged: false, isTouched: false });
  });

  describe("touched and focused", () => {
    it("the list is focused while one of its items is", () => {
      const control = new FormArrayControl([], emails).patchControlValue([work, home]).markFocused("home");
      expect(control.items.map((item) => item.control.isFocused)).toEqual([false, true]);
      expect(control).toMatchObject({ isFocused: true, isTouched: false });
    });

    it("the list is touched when one of its items is", () => {
      const control = new FormArrayControl([], emails)
        .patchControlValue([work, home])
        .markFocused("home")
        .markBlurred("home");
      expect(control.items.map((item) => item.control.isTouched)).toEqual([false, true]);
      expect(control).toMatchObject({ isFocused: false, isTouched: true });
    });

    it("markTouched touches the item with that key, or every item without one", () => {
      const control = new FormArrayControl([], emails).patchControlValue([work, home]);
      expect(control.markTouched("work").items.map((item) => item.control.isTouched)).toEqual([true, false]);
      expect(control.markTouched().items.map((item) => item.control.isTouched)).toEqual([true, true]);
    });
  });

  describe("validationState", () => {
    it("is Invalid when an item is, but the error is in the item's control, not in the list's", () => {
      const control = new FormArrayControl([], emails).update("work", workEmail).update("home", incompleteEmail);
      expect(control.validationState).toEqual({ result: Invalid, errorsState: {}, customErrors: {} });
      expect(control.items.map((item) => item.control.validationState.result)).toEqual([Valid, Invalid]);
      expect(control.update("home", homeEmail).validationState.result).toBe(Valid);
    });

    it("is Invalid when a rule of the list fails, although every item is Valid", () => {
      const atMostOne = { maxLength: { parameter: 1, message: "Only one" } };
      const control = new FormArrayControl([], { ...emails, arrayRules: atMostOne }).patchControlValue([work, home]);
      expect(control.items.map((item) => item.control.validationState.result)).toEqual([Valid, Valid]);
      expect(control.validationState).toEqual({
        result: Invalid,
        errorsState: { maxLength: { type: "tooLong", result: Invalid, message: "Only one" } },
        customErrors: {},
      });
    });

    it("counts only the items that are not empty", () => {
      const control = new FormArrayControl([], { ...colors, arrayRules: twoOrMore })
        .update("red", checked)
        .update("green", unchecked)
        .update("blue", unchecked);
      expect(control.validationState.errorsState.minLength).toEqual({
        type: "tooShort",
        result: Invalid,
        message: "Choose two or more",
      });
      expect(control.update("blue", checked).validationState.result).toBe(Valid);
    });

    it("when the list is required, an empty item is not enough", () => {
      const required = { required: { parameter: true, message: "Add an email" } };
      const control = new FormArrayControl([], { ...emails, arrayRules: required });
      expect(control.validationState.errorsState.required).toEqual({
        type: "valueMissing",
        result: Invalid,
        message: "Add an email",
      });
      expect(control.update("work", emptyEmail).validationState.result).toBe(Invalid);
      expect(control.update("work", workEmail).validationState.result).toBe(Valid);
    });

    it("has nothing to check when it is optional and has no items, or only empty ones", () => {
      const control = new FormArrayControl([], { ...emails, arrayRules: twoOrMore });
      expect(control.validationState.result).toBe(NotApplicable);
      expect(control.update("work", emptyEmail).validationState.result).toBe(NotApplicable);
    });

    it("gives the custom rules about the list its data, also when it is empty", () => {
      const validate = vi.fn<ArrayCustomRule<ElementKind.Email>["validate"]>(() => Invalid);
      const customRules = [{ name: "custom", validate, message: "Not this list" }];
      const control = new FormArrayControl([], { ...emails, customRules });
      expect(control.validationState).toEqual({
        result: Invalid,
        errorsState: {},
        customErrors: { custom: { type: "customError", result: Invalid, message: "Not this list" } },
      });
      expect(validate).toHaveBeenLastCalledWith({ controlValue: [], items: [], disabled: false });

      expect(control.update("work", workEmail).validationState.result).toBe(Invalid);
      expect(validate).toHaveBeenLastCalledWith({
        controlValue: [work],
        items: [{ ...work, value: "ada@work.com", disabled: false }],
        disabled: false,
      });
    });
  });

  describe("disabled", () => {
    it("the list is disabled only when it has items and all of them are disabled", () => {
      const control = new FormArrayControl([], emails).update("work", disabledWorkEmail).update("home", homeEmail);
      expect(control.isDisabled).toBe(false);
      expect(control.removeItem("home").isDisabled).toBe(true);
    });

    it("does not validate a disabled list, and does not run its custom rules, but keeps its value", () => {
      const validate = vi.fn<ArrayCustomRule<ElementKind.Email>["validate"]>(() => Invalid);
      const control = new FormArrayControl([], {
        ...emails,
        arrayRules: twoOrMore,
        customRules: [{ name: "custom", validate }],
      }).update("work", disabledWorkEmail);
      expect(control.validationState.result).toBe(NotApplicable);
      expect(validate).not.toHaveBeenCalled();
      expect(control.data).toMatchObject({ controlValue: [work], disabled: true });
    });

    it("a valid list is still Valid when one of its items becomes disabled: the item still counts", () => {
      const control = new FormArrayControl([], { ...colors, arrayRules: twoOrMore })
        .update("red", checked)
        .update("green", checked);
      expect(control.validationState.result).toBe(Valid);
      expect(control.update("green", disabledChecked).validationState.result).toBe(Valid);
    });

    it("does not validate a disabled item", () => {
      const control = new FormArrayControl([], emails)
        .update("work", workEmail)
        .update("home", disabledIncompleteEmail);
      expect(control.validationState.result).toBe(Valid);
    });
  });

  describe("changing the rules", () => {
    it("setRules changes the rules of every item: the current ones and those added later", () => {
      const original = new FormArrayControl([], emails).addItem("work");
      const changed = original.setRules({ required: { parameter: true } }).addItem("home");
      expect(changed.items.map((item) => item.control.validationState.result)).toEqual([Invalid, Invalid]);
      expect(original.items[0]?.control.validationState.result).toBe(NotApplicable);
    });

    it("setArrayRules adds or replaces the rules of the list, and keeps the others", () => {
      const original = new FormArrayControl([], { ...emails, arrayRules: twoOrMore }).addItem("work", "ada@work.com");
      const changed = original.setArrayRules({ required: { parameter: true } });
      expect(changed.validationState.errorsState).toMatchObject({
        required: { result: Valid },
        minLength: { result: Invalid },
      });
      expect(changed.setArrayRules({ minLength: undefined }).validationState.result).toBe(Valid);
      expect(original.validationState.errorsState).not.toHaveProperty("required");
    });

    it("setCustomRule adds a rule about the list, or replaces the one with the same name", () => {
      const control = new FormArrayControl([], emails).setCustomRule({ name: "custom", validate: () => Invalid });
      expect(control.validationState.result).toBe(Invalid);

      const replaced = control.setCustomRule({ name: "custom", validate: () => Valid });
      expect(replaced.validationState.result).toBe(Valid);
      expect(Object.keys(replaced.validationState.customErrors)).toEqual(["custom"]);
    });
  });

  it("the attributes of an item have the name of the field and its own rules, not the ones of the list", () => {
    const control = new FormArrayControl([], {
      ...colors,
      arrayRules: { required: { parameter: true } },
    }).update("red", unchecked);
    expect(control.items[0]?.control.attributes).toEqual({ name: "colors", type: "checkbox" });
  });

  describe("focusElement", () => {
    it("focuses the item with that key", () => {
      const focus = vi.fn<ElementHandle["focus"]>();
      const control = new FormArrayControl([], emails)
        .update("work", workEmail)
        .update("home", new ElementAdapter(homeEmail.snapshot, { ...handle, focus }));
      expect(control.focusElement("home", { preventScroll: true })).toBe(true);
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    });

    it.each([
      { name: "the first invalid item", first: workEmail, second: incompleteEmail, focused: "second" },
      { name: "the first item when none is invalid", first: workEmail, second: homeEmail, focused: "first" },
      { name: "the first enabled item when none is invalid", first: disabledWorkEmail, second: homeEmail, focused: "second" },
    ])("without a key, focuses $name", ({ first, second, focused }) => {
      const focus = vi.fn<(item: string) => void>();
      const control = new FormArrayControl([], emails)
        .update("first", new ElementAdapter(first.snapshot, { ...handle, focus: () => focus("first") }))
        .update("second", new ElementAdapter(second.snapshot, { ...handle, focus: () => focus("second") }));
      expect(control.focusElement()).toBe(true);
      expect(focus.mock.calls).toEqual([[focused]]);
    });

    it("skips an invalid item without an element", () => {
      const focus = vi.fn<ElementHandle["focus"]>();
      const control = new FormArrayControl([], emails)
        .addItem("home", "ada@")
        .update("work", new ElementAdapter(workEmail.snapshot, { ...handle, focus }));
      expect(control.focusElement()).toBe(true);
      expect(focus).toHaveBeenCalledOnce();
    });

    it("returns false when no item has the key, or there is no element", () => {
      const control = new FormArrayControl([], emails).addItem("work");
      expect(control.focusElement("other")).toBe(false);
      expect(control.focusElement()).toBe(false);
    });
  });
});
