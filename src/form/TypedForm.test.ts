import { describe, expect, it, vi } from "vitest";
import { ElementAdapter, type ElementHandle, type FrameworkAdapters } from "../element/adapter.js";
import type { InputSnapshot, SelectSnapshot, TextareaSnapshot } from "../element/snapshots.js";
import { ElementKind } from "../element/types.js";
import { DuplicateKeyError, KindMismatchError, PayloadError, SubscriptionLoopError, ToPayloadError } from "../errors.js";
import { ValidationResultEnum } from "../validation/types.js";
import { createTypedForm } from "./TypedForm.js";
import type { FieldsConfig } from "./types.js";

// What the form adds: it creates the controls, combines them, runs the subscriptions and creates the payload.
// What each control does is in its own tests.

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

// A small "framework": its elements are plain objects

interface Elements {
  readonly input: InputSnapshot & Partial<ElementHandle>;
  readonly textarea: TextareaSnapshot & Partial<ElementHandle>;
  readonly select: SelectSnapshot & Partial<ElementHandle>;
}

const nothing = () => {};

const adapters: FrameworkAdapters<Elements> = {
  input: ({ focus = nothing, blur = nothing, ...snapshot }) => new ElementAdapter(snapshot, { focus, blur }),
  textarea: ({ focus = nothing, blur = nothing, ...snapshot }) => new ElementAdapter(snapshot, { focus, blur }),
  select: ({ focus = nothing, blur = nothing, ...snapshot }) => new ElementAdapter(snapshot, { focus, blur }),
};

const emptyInput: Elements["input"] = {
  disabled: false,
  type: "text",
  value: "",
  badInput: false,
  checked: false,
  files: [],
};

const emptyName: Elements["input"] = emptyInput;
const adaName: Elements["input"] = { ...emptyInput, value: "Ada" };

const emptyAge: Elements["input"] = { ...emptyInput, type: "number" };
const age36: Elements["input"] = { ...emptyAge, value: "36" };
const age9: Elements["input"] = { ...emptyAge, value: "9" };

const workEmail: Elements["input"] = { ...emptyInput, type: "email", value: "ada@work.com" };
const incompleteEmail: Elements["input"] = { ...workEmail, value: "ada@" };

// A form with a field of text, a number and a list

interface User {
  name: string;
  age: number;
  emails: string[];
}

const fields = {
  name: {
    kind: ElementKind.Text,
    toPayload: ({ controlValue }) => controlValue,
    rules: { required: { parameter: true, message: "Tell us your name" } },
  },
  age: {
    kind: ElementKind.Number,
    toPayload: ({ controlValue }) => {
      if (Number.isNaN(controlValue)) throw new ToPayloadError("age is empty");
      return controlValue;
    },
    rules: { min: { parameter: 18, message: "Adults only" } },
  },
  emails: {
    kind: ElementKind.Email,
    array: true,
    toPayload: ({ controlValue }) => controlValue.map((item) => item.controlValue),
    arrayRules: { maxLength: { parameter: 2, message: "Two at most" } },
  },
} satisfies FieldsConfig<User>;

const user = createTypedForm<User>()({ adapters, fields });

describe("TypedForm", () => {
  describe("a new form", () => {
    it("has an empty control for each field, and nothing has changed", () => {
      expect(user.controls.name).toMatchObject({ name: "name", kind: ElementKind.Text, controlValue: "" });
      expect(user.controls.age).toMatchObject({ name: "age", kind: ElementKind.Number, controlValue: NaN });
      expect(user.controls.emails).toMatchObject({ name: "emails", kind: ElementKind.Email, items: [] });
      expect(user).toMatchObject({ hasChanged: false, isTouched: false });
    });

    it("validates its fields before any element is read", () => {
      expect(user.result).toBe(Invalid);
      expect(user.controls.name.validationState.errorsState.required?.message).toBe("Tell us your name");
    });

    it("reads each element with the adapter of its tag", () => {
      const form = createTypedForm<{ comments: string; color: string }>()({
        adapters,
        fields: {
          comments: { kind: ElementKind.Textarea, toPayload: ({ value }) => value },
          color: { kind: ElementKind.Select, toPayload: ({ value }) => value },
        },
      })
        .updateField("comments", { disabled: false, value: "hello" })
        .updateField("color", {
          disabled: false,
          multiple: false,
          options: [{ value: "red", selected: true, disabled: false }],
        });
      expect(form.getPayload()).toEqual({ comments: "hello", color: "red" });
    });
  });

  describe("updateField", () => {
    it("changes that field in a new form, and reuses the other controls", () => {
      const changed = user.updateField("name", adaName);
      expect(changed.controls.name.controlValue).toBe("Ada");
      expect(changed.controls.age).toBe(user.controls.age);
      expect(changed.controls.emails).toBe(user.controls.emails);
      expect(user.controls.name.controlValue).toBe("");
    });

    it("returns the same form when the element has not changed", () => {
      const form = user.updateField("name", adaName);
      expect(form.updateField("name", { ...adaName })).toBe(form);
    });

    it("updates one item of an array field, by its key", () => {
      const form = user.updateField("emails", workEmail, "work");
      expect(form.controls.emails.controlValue).toEqual([{ key: "work", controlValue: "ada@work.com" }]);
    });

    it("throws KindMismatchError when the element is of another kind", () => {
      expect(() => user.updateField("age", adaName)).toThrow(KindMismatchError);
    });
  });

  describe("removeElement", () => {
    it("keeps the value of the field", () => {
      const form = user.updateField("name", adaName).removeElement("name");
      expect(form.controls.name.controlValue).toBe("Ada");
      expect(form.focusField("name")).toBe(false);
    });

    it("keeps the item of an array field", () => {
      const form = user.updateField("emails", workEmail, "work").removeElement("emails", "work");
      expect(form.controls.emails.items).toHaveLength(1);
      expect(form.focusField("emails")).toBe(false);
    });

    it("removes the option of a radio group that belongs to the element", () => {
      const red: Elements["input"] = { ...emptyInput, type: "radio", value: "red" };
      const green: Elements["input"] = { ...red, value: "green" };
      const form = createTypedForm<{ color: string }>()({
        adapters,
        fields: { color: { kind: ElementKind.RadioGroup, toPayload: ({ value }) => value } },
      })
        .updateField("color", red)
        .updateField("color", green)
        .removeElement("color", red);
      expect(form.controls.color.data.options).toEqual([{ value: "green", selected: false, disabled: false }]);
    });
  });

  it("addItem and removeItem change the list of an array field", () => {
    const form = user.addItem("emails", "work", "ada@work.com").addItem("emails", "home");
    expect(form.controls.emails.controlValue).toEqual([
      { key: "work", controlValue: "ada@work.com" },
      { key: "home", controlValue: "" },
    ]);
    expect(form.removeItem("emails", "work").controls.emails.controlValue).toEqual([{ key: "home", controlValue: "" }]);
    expect(() => form.addItem("emails", "work")).toThrow(DuplicateKeyError);
    expect(form.removeItem("emails", "other")).toBe(form);
  });

  describe("values of several fields at once", () => {
    it("setControlValue changes only the given fields, and not their initial values", () => {
      const form = user.setControlValue({ name: "Ada", emails: [{ key: 1, controlValue: "ada@work.com" }] });
      expect(form.controls.name).toMatchObject({ controlValue: "Ada", initialControlValue: "" });
      expect(form.controls.emails.items).toHaveLength(1);
      expect(form.controls.age).toBe(user.controls.age);
      expect(form.hasChanged).toBe(true);
    });

    it("patchControlValue changes the initial values too, so the form has not changed", () => {
      const form = user.patchControlValue({ name: "Ada", age: 36 });
      expect(form.controls.name).toMatchObject({ controlValue: "Ada", initialControlValue: "Ada" });
      expect(form.controls.age).toMatchObject({ controlValue: 36, initialControlValue: 36 });
      expect(form.hasChanged).toBe(false);
    });

    it("setInitialControlValue does not change the current values", () => {
      const form = user.setInitialControlValue({ name: "Ada" });
      expect(form.controls.name).toMatchObject({ controlValue: "", initialControlValue: "Ada" });
      expect(form.hasChanged).toBe(true);
    });

    it("ignores a field given as undefined", () => {
      expect(user.setControlValue({ name: undefined })).toBe(user);
    });

    it("returns the same form when the values are the same", () => {
      const form = user.patchControlValue({ name: "Ada" });
      expect(form.setControlValue({ name: "Ada" })).toBe(form);
      expect(form.patchControlValue({ name: "Ada" })).toBe(form);
    });

    it("reset restores the initial value of every field", () => {
      const form = user
        .patchControlValue({ name: "Ada", age: 36 })
        .setControlValue({ name: "Grace", age: 85 })
        .addItem("emails", "work")
        .markAllTouched()
        .reset();
      expect(form.controls.name.controlValue).toBe("Ada");
      expect(form.controls.age.controlValue).toBe(36);
      expect(form.controls.emails.items).toEqual([]);
      expect(form).toMatchObject({ hasChanged: false, isTouched: false });
      expect(form.reset()).toBe(form);
    });
  });

  describe("focused and touched", () => {
    it("markFocused and markBlurred change that field, and the form is touched when one field is", () => {
      const focused = user.markFocused("name");
      expect(focused.controls.name.isFocused).toBe(true);
      expect(focused.isTouched).toBe(false);

      const blurred = focused.markBlurred("name");
      expect(blurred.controls.name).toMatchObject({ isFocused: false, isTouched: true });
      expect(blurred.isTouched).toBe(true);
    });

    it("take the key of the item in an array field", () => {
      const form = user.addItem("emails", "work").addItem("emails", "home").markTouched("emails", "home");
      expect(form.controls.emails.items.map((item) => item.control.isTouched)).toEqual([false, true]);
    });

    it("markAllTouched touches every field, and every item", () => {
      const form = user.addItem("emails", "work").markAllTouched();
      expect(form.controls.name.isTouched).toBe(true);
      expect(form.controls.age.isTouched).toBe(true);
      expect(form.controls.emails.items[0]?.control.isTouched).toBe(true);
    });
  });

  describe("result", () => {
    it("is Invalid when one field is, and Valid when the rest have nothing to check", () => {
      const valid = user.updateField("name", adaName);
      expect(valid.controls.age.validationState.result).toBe(NotApplicable);
      expect(valid.result).toBe(Valid);
      expect(valid.updateField("age", age9).result).toBe(Invalid);
    });

    it("is NotApplicable when no field has anything to check", () => {
      const form = createTypedForm<{ nickname: string }>()({
        adapters,
        fields: { nickname: { kind: ElementKind.Text, toPayload: ({ value }) => value } },
      });
      expect(form.result).toBe(NotApplicable);
    });

    it("is not blocked by a disabled field", () => {
      expect(user.updateField("name", { ...emptyName, disabled: true }).result).toBe(NotApplicable);
    });
  });

  describe("getPayload", () => {
    it("is every field, converted by its toPayload", () => {
      const form = user
        .updateField("name", adaName)
        .updateField("age", age36)
        .updateField("emails", workEmail, "work");
      expect(form.getPayload()).toEqual({ name: "Ada", age: 36, emails: ["ada@work.com"] });
    });

    it("returns a PayloadError with every reason, in the order of the fields", () => {
      const payload = user
        .updateField("age", age9)
        .setControlValue({
          emails: [
            { key: "work", controlValue: "ada@work.com" },
            { key: "home", controlValue: "ada@" },
            { key: "school", controlValue: "ada@school.com" },
          ],
        })
        .getPayload();
      expect(payload).toBeInstanceOf(PayloadError);
      expect((payload as PayloadError).reasons).toEqual([
        { field: "name", rule: "required", message: "Tell us your name" },
        { field: "age", rule: "min", message: "Adults only" },
        { field: "emails", rule: "maxLength", message: "Two at most" },
        { field: "emails", key: "home", rule: "type" },
      ]);
    });

    it("has the custom rules that fail among the reasons", () => {
      const form = createTypedForm<{ nickname: string }>()({
        adapters,
        fields: {
          nickname: {
            kind: ElementKind.Text,
            toPayload: ({ value }) => value,
            customRules: [{ name: "notAdmin", validate: () => Invalid, message: "Choose another one" }],
          },
        },
      });
      expect((form.getPayload() as PayloadError).reasons).toEqual([
        { field: "nickname", rule: "notAdmin", message: "Choose another one" },
      ]);
    });

    it("has a ToPayloadError among the reasons", () => {
      const payload = user.updateField("name", adaName).updateField("age", emptyAge).getPayload();
      expect((payload as PayloadError).reasons).toEqual([{ field: "age", rule: "toPayload", message: "age is empty" }]);
    });

    it("does not catch any other error of toPayload: it is a bug", () => {
      const form = createTypedForm<{ nickname: string }>()({
        adapters,
        fields: {
          nickname: {
            kind: ElementKind.Text,
            toPayload: () => {
              throw new TypeError("a bug");
            },
          },
        },
      });
      expect(() => form.getPayload()).toThrow(TypeError);
      expect(() => form.getPartialPayload()).toThrow(TypeError);
    });

    it("does not call toPayload for an invalid field, but does for a disabled one", () => {
      const toPayload = vi.fn(({ value }: { value: string }) => value);
      const form = createTypedForm<{ nickname: string }>()({
        adapters,
        fields: { nickname: { kind: ElementKind.Text, toPayload, rules: { minLength: { parameter: 5 } } } },
      });
      expect(form.updateField("nickname", adaName).getPayload()).toBeInstanceOf(PayloadError);
      expect(toPayload).not.toHaveBeenCalled();
      expect(form.updateField("nickname", { ...adaName, disabled: true }).getPayload()).toEqual({ nickname: "Ada" });
    });

    it("getPartialPayload has undefined for the fields that are invalid or cannot be converted", () => {
      expect(user.updateField("emails", workEmail, "work").getPartialPayload()).toEqual({
        name: undefined,
        age: undefined,
        emails: ["ada@work.com"],
      });
    });
  });

  describe("focus", () => {
    it("focusField focuses the element, and returns false when there is none", () => {
      const focus = vi.fn<ElementHandle["focus"]>();
      const form = user.updateField("name", { ...adaName, focus });
      expect(form.focusField("name", { preventScroll: true })).toBe(true);
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
      expect(form.focusField("age")).toBe(false);
    });

    it("focusFirstInvalid focuses the first invalid field that has an element, and names the ones it skipped", () => {
      const focusAge = vi.fn<ElementHandle["focus"]>();
      const focusEmail = vi.fn<ElementHandle["focus"]>();
      const form = user
        .updateField("emails", { ...incompleteEmail, focus: focusEmail }, "work")
        .updateField("age", { ...age9, focus: focusAge });
      expect(form.focusFirstInvalid()).toEqual({ focused: "age", skipped: ["name"] });
      expect(focusAge).toHaveBeenCalledOnce();
      expect(focusEmail).not.toHaveBeenCalled();
    });

    it("focusFirstInvalid focuses nothing when no invalid field has an element, or none is invalid", () => {
      expect(user.focusFirstInvalid()).toEqual({ focused: undefined, skipped: ["name"] });
      expect(user.updateField("name", adaName).focusFirstInvalid()).toEqual({ focused: undefined, skipped: [] });
    });
  });

  describe("subscriptions", () => {
    interface Order {
      total: number;
      shipping: number;
      license: string;
    }

    const orderFields = {
      total: { kind: ElementKind.Number, toPayload: ({ controlValue }) => controlValue },
      shipping: { kind: ElementKind.Number, toPayload: ({ controlValue }) => controlValue },
      license: { kind: ElementKind.Text, toPayload: ({ controlValue }) => controlValue },
    } satisfies FieldsConfig<Order>;

    const total200: Elements["input"] = { ...emptyAge, value: "200" };

    const order = createTypedForm<Order>()({
      adapters,
      fields: orderFields,
      subscriptions: {
        shipping: ({ on }) => {
          on("total", "controlValue", (total, shipping) => shipping.setControlValue(total > 100 ? 0 : 10));
        },
        license: ({ on }) => {
          on("total", (total) => total.controlValue > 100, (isExpensive, license) =>
            license.setRules({ required: { parameter: isExpensive } }));
        },
      },
    });

    it("run when the form is created, and a value set then is the initial one", () => {
      expect(order.controls.shipping).toMatchObject({ controlValue: 10, initialControlValue: 10 });
      expect(order.controls.license.attributes.required).toBe(false);
      expect(order.hasChanged).toBe(false);
    });

    it("the initial value set when the form is created stays when the element is read", () => {
      const form = order.updateField("shipping", { ...emptyAge, value: "10" });
      expect(form.hasChanged).toBe(false);
      expect(form.updateField("shipping", { ...emptyAge, value: "5" }).controls.shipping).toMatchObject({
        controlValue: 5,
        initialControlValue: 10,
        hasChanged: true,
      });
    });

    it("run again when what they watch changes, before the new form is returned", () => {
      const form = order.updateField("total", total200);
      expect(form.controls.shipping.controlValue).toBe(0);
      expect(form.controls.license.validationState.result).toBe(Invalid);
      expect(order.controls.shipping.controlValue).toBe(10);
    });

    it("run for every method that changes a field", () => {
      expect(order.setControlValue({ total: 200 }).controls.shipping.controlValue).toBe(0);
      expect(order.patchControlValue({ total: 200 }).controls.shipping.controlValue).toBe(0);
      expect(order.setControlValue({ total: 200 }).reset().controls.shipping.controlValue).toBe(10);
    });

    it("do not run when something else changes", () => {
      const react = vi.fn();
      const form = createTypedForm<Order>()({
        adapters,
        fields: orderFields,
        subscriptions: {
          shipping: ({ on }) => {
            on("total", "validationState", (state, shipping) => {
              react(state.result);
              return shipping;
            });
          },
        },
      });
      expect(react).toHaveBeenCalledTimes(1);

      // `validationState` is a new object each time, with the same content
      const focused = form.markFocused("total").setControlValue({ license: "B" });
      expect(react).toHaveBeenCalledTimes(1);

      focused.setControlValue({ total: 5 });
      expect(react).toHaveBeenCalledTimes(2);
      expect(react).toHaveBeenLastCalledWith(Valid);
    });

    it("see every change of the same call, never half of them", () => {
      const seen = vi.fn();
      createTypedForm<Order>()({
        adapters,
        fields: orderFields,
        subscriptions: {
          license: ({ on }) => {
            on("total", "controlValue", (total, license) => {
              seen(total, license.controlValue);
              return license;
            });
          },
        },
      }).setControlValue({ total: 5, license: "B" });
      expect(seen.mock.calls).toEqual([[NaN, ""], [5, "B"]]);
    });

    it("can trigger others, whatever the order they are written in", () => {
      const form = createTypedForm<{ a: number; b: number; c: number }>()({
        adapters,
        fields: {
          a: { kind: ElementKind.Number, toPayload: ({ controlValue }) => controlValue },
          b: { kind: ElementKind.Number, toPayload: ({ controlValue }) => controlValue },
          c: { kind: ElementKind.Number, toPayload: ({ controlValue }) => controlValue },
        },
        subscriptions: {
          c: ({ on }) => on("b", "controlValue", (b, c) => c.setControlValue(b + 1)),
          b: ({ on }) => on("a", "controlValue", (a, b) => b.setControlValue(a + 1)),
        },
      }).setControlValue({ a: 1 });
      expect(form.controls.b.controlValue).toBe(2);
      expect(form.controls.c.controlValue).toBe(3);
    });

    it("throw SubscriptionLoopError when they never settle, with the fields involved", () => {
      const form = createTypedForm<{ a: number; b: number; c: string }>()({
        adapters,
        fields: {
          a: { kind: ElementKind.Number, toPayload: ({ controlValue }) => controlValue },
          b: { kind: ElementKind.Number, toPayload: ({ controlValue }) => controlValue },
          c: { kind: ElementKind.Text, toPayload: ({ controlValue }) => controlValue },
        },
        subscriptions: {
          a: ({ on }) => on("b", "controlValue", (b, a) => a.setControlValue(b + 1)),
          b: ({ on }) => on("a", "controlValue", (a, b) => b.setControlValue(a + 1)),
          c: ({ on }) => on("a", (a) => a.isTouched, (_isTouched, c) => c),
        },
      });
      expect(() => form.setControlValue({ a: 1 })).toThrow(SubscriptionLoopError);
      expect(() => form.setControlValue({ a: 1 })).toThrow(expect.objectContaining({ fields: ["a", "b"] }));
    });

    it("can watch a field and change the rules of an array field", () => {
      const form = createTypedForm<{ isTeam: boolean; members: string[] }>()({
        adapters,
        fields: {
          isTeam: { kind: ElementKind.Checkbox, toPayload: ({ checked }) => checked },
          members: {
            kind: ElementKind.Text,
            array: true,
            toPayload: ({ controlValue }) => controlValue.map((item) => item.controlValue),
          },
        },
        subscriptions: {
          members: ({ on }) =>
            on("isTeam", "controlValue", (isTeam, members) => members.setArrayRules({ required: { parameter: isTeam } })),
        },
      });
      expect(form.result).not.toBe(Invalid);
      expect(form.setControlValue({ isTeam: true }).result).toBe(Invalid);
    });
  });
});
