import { describe, expect, it } from "vitest";
import { ElementAdapter, type ElementHandle } from "../../element/adapter.js";
import type { InputSnapshot } from "../../element/snapshots.js";
import { ElementKind } from "../../element/types.js";
import { KindMismatchError } from "../../errors.js";
import type { RulesFor } from "../../kind/types.js";
import { ValidationResultEnum } from "../../validation/types.js";
import type { ControlInit, CustomRule } from "../types.js";
import { FileControl } from "./FileControl.js";

// Only what a file input adds. What every kind shares is in FormControl.test.ts, and its rules in FileValidations.test.ts.
// Files are compared with `toEqual` or `toBe`: for `toMatchObject`, two different files are equal.

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

type FileRules = RulesFor<ElementKind.File>;

// The arguments of the constructor

const init: ControlInit<ElementKind.File> = { kind: ElementKind.File, name: "attachments" };

const noRules: FileRules = {};

const emptySnapshot: InputSnapshot = {
  disabled: false,
  type: "file",
  value: "",
  badInput: false,
  checked: false,
  files: [],
};

const noElement = new ElementAdapter(emptySnapshot);

// The files that the user chooses

const photo = new File(["a photo"], "photo.png", { type: "image/png" });
const invoice = new File(["an invoice"], "invoice.pdf", { type: "application/pdf" });

// The elements that the framework reads. The `value` of a file input is a fake path to its first file.

const handle: ElementHandle = { focus: () => {}, blur: () => {} };

const emptyElement = new ElementAdapter(emptySnapshot, handle);
const photoElement = new ElementAdapter(
  { ...emptySnapshot, value: "C:\\fakepath\\photo.png", files: [photo] },
  handle,
);
const photoAndInvoiceElement = new ElementAdapter(
  { ...emptySnapshot, value: "C:\\fakepath\\photo.png", files: [photo, invoice] },
  handle,
);

describe("FileControl", () => {
  describe("controlValue", () => {
    it("is an empty list before any element is read", () => {
      expect(new FileControl(noElement, noRules, init).controlValue).toEqual([]);
    });

    it("is the list of the element's files, with the same File instances", () => {
      const { controlValue } = new FileControl(noElement, noRules, init).update(photoAndInvoiceElement);
      expect(controlValue).toHaveLength(2);
      expect(controlValue[0]).toBe(photo);
      expect(controlValue[1]).toBe(invoice);
    });

    it("comes with `files` in `data`, without the element's fake path", () => {
      const control = new FileControl(noElement, noRules, init).update(photoElement);
      expect(control.data).toEqual({ controlValue: [photo], files: [photo], disabled: false });
    });
  });

  describe("comparing files", () => {
    it("returns the same control when the same files are read in a new list", () => {
      const control = new FileControl(noElement, noRules, init).update(photoElement);
      const sameFilesElement = new ElementAdapter({ ...photoElement.snapshot, files: [photo] }, handle);
      expect(control.update(sameFilesElement)).toBe(control);
      expect(control.setControlValue([photo])).toBe(control);
    });

    it("is a change when a file is added, and not any more when it is removed", () => {
      const control = new FileControl(noElement, noRules, init).update(photoElement);
      const added = control.update(photoAndInvoiceElement);
      expect(added.hasChanged).toBe(true);
      expect(added.update(photoElement).hasChanged).toBe(false);
    });

    it("is a change when the file is another one with the same name: its content may be different", () => {
      const newPhoto = new File(["a photo"], "photo.png", { type: "image/png" });
      const newPhotoElement = new ElementAdapter({ ...photoElement.snapshot, files: [newPhoto] }, handle);
      const control = new FileControl(noElement, noRules, init).update(photoElement).update(newPhotoElement);
      expect(control.controlValue[0]).toBe(newPhoto);
      expect(control.hasChanged).toBe(true);
    });
  });

  describe("setControlValue", () => {
    it("changes `files` with it in a new control, and leaves the original as it was", () => {
      const original = new FileControl(noElement, noRules, init).update(photoElement);
      const changed = original.setControlValue([invoice]);
      expect(changed.data).toEqual({ controlValue: [invoice], files: [invoice], disabled: false });
      expect(changed.hasChanged).toBe(true);
      expect(original.data).toEqual({ controlValue: [photo], files: [photo], disabled: false });
    });

    it("removes the files with an empty list", () => {
      const control = new FileControl(noElement, noRules, init).update(photoElement).setControlValue([]);
      expect(control.data).toEqual({ controlValue: [], files: [], disabled: false });
    });
  });

  it.each([
    { method: "setControlValue", property: "controlValue" },
    { method: "patchControlValue", property: "initialControlValue" },
    { method: "setInitialControlValue", property: "initialControlValue" },
  ] as const)("$method keeps its own list: changing the given one later does nothing", ({ method, property }) => {
    const files = [photo];
    const control = new FileControl(noElement, noRules, init)[method](files);
    files.push(invoice);
    expect(control[property]).toEqual([photo]);
  });

  describe("reset", () => {
    it("removes the files when the field started empty", () => {
      const control = new FileControl(noElement, noRules, init).update(emptyElement).update(photoElement).reset();
      expect(control.data).toEqual({ controlValue: [], files: [], disabled: false });
      expect(control.hasChanged).toBe(false);
    });

    it("restores the files given to patchControlValue", () => {
      const control = new FileControl(noElement, noRules, init)
        .update(emptyElement)
        .patchControlValue([photo])
        .setControlValue([invoice])
        .reset();
      expect(control.controlValue).toEqual([photo]);
    });
  });

  describe("validationState", () => {
    it("when it is required, it needs a file", () => {
      const required: FileRules = { required: { parameter: true, message: "Attach a file" } };
      const control = new FileControl(noElement, required, init);
      expect(control.update(emptyElement).validationState).toEqual({
        result: Invalid,
        errorsState: { required: { type: "valueMissing", result: Invalid, message: "Attach a file" } },
        customErrors: {},
      });
      expect(control.update(photoElement).validationState.result).toBe(Valid);
    });

    it("validates every file, not only the first one", () => {
      const onlyImages: FileRules = { accept: { parameter: "image/*", message: "Only images" } };
      const control = new FileControl(noElement, onlyImages, init);
      expect(control.update(photoElement).validationState.result).toBe(Valid);
      expect(control.update(photoAndInvoiceElement).validationState).toEqual({
        result: Invalid,
        errorsState: { accept: { type: "typeMismatch", result: Invalid, message: "Only images" } },
        customErrors: {},
      });
    });

    it("has nothing to check when it is optional and empty", () => {
      const onlyImages: FileRules = { accept: { parameter: "image/*" } };
      const control = new FileControl(noElement, onlyImages, init).update(emptyElement);
      expect(control.validationState.result).toBe(NotApplicable);
    });

    it("does not validate a disabled field, but keeps its files", () => {
      const onlyImages: FileRules = { accept: { parameter: "image/*" } };
      const disabledInvoiceElement = new ElementAdapter(
        { ...emptySnapshot, disabled: true, value: "C:\\fakepath\\invoice.pdf", files: [invoice] },
        handle,
      );
      const control = new FileControl(noElement, onlyImages, init).update(disabledInvoiceElement);
      expect(control.validationState.result).toBe(NotApplicable);
      expect(control.data).toEqual({ controlValue: [invoice], files: [invoice], disabled: true });
    });

    it("gives the custom rules the files, for example to limit how many there are", () => {
      const onlyOne: CustomRule<ElementKind.File> = {
        name: "onlyOne",
        validate: ({ files }) => (files.length > 1 ? Invalid : Valid),
        message: "Attach only one file",
      };
      const control = new FileControl(noElement, noRules, { ...init, customRules: [onlyOne] });
      expect(control.update(photoElement).validationState.result).toBe(Valid);
      expect(control.update(photoAndInvoiceElement).validationState).toEqual({
        result: Invalid,
        errorsState: {},
        customErrors: { onlyOne: { type: "customError", result: Invalid, message: "Attach only one file" } },
      });
    });
  });

  it("attributes: `accept`, but not `pattern`, which a file input does not have", () => {
    const rules: FileRules = {
      required: { parameter: true },
      accept: { parameter: "image/*,.pdf" },
      pattern: { parameter: "invoice.*" },
    };
    expect(new FileControl(noElement, rules, init).attributes).toEqual({
      name: "attachments",
      type: "file",
      required: true,
      accept: "image/*,.pdf",
    });
  });

  it("throws KindMismatchError when the element is a text input", () => {
    const textElement = new ElementAdapter({ ...emptySnapshot, type: "text" }, handle);
    expect(() => new FileControl(noElement, noRules, init).update(textElement)).toThrow(KindMismatchError);
  });
});
