import { describe, expect, it } from "vitest";
import { InvalidAcceptError, InvalidPatternError } from "../../errors.js";
import { ValidationResultEnum, type ValidationContext } from "../types.js";
import { FileValidations, type FileRules } from "./FileValidations.js";

const { Valid, Invalid, NotApplicable } = ValidationResultEnum;

const enabled: ValidationContext = { disabled: false };
const disabled: ValidationContext = { disabled: true };

const file = (name: string, type = "") => new File(["content"], name, { type });

const photo = file("photo.png", "image/png");
const invoice = file("invoice.pdf", "application/pdf");
const notes = file("notes.txt", "text/plain");
/** What a browser puts in the form data when no file was chosen. */
const nameless = file("", "application/octet-stream");

const validate = (rules: FileRules, value: readonly File[], context = enabled) =>
  new FileValidations(rules).validate(value, context);

const allRules: FileRules = {
  required: { parameter: true },
  accept: { parameter: "image/*" },
  pattern: { parameter: "photo.*" },
};

describe("FileValidations", () => {
  describe("required", () => {
    const rules: FileRules = {
      required: { parameter: true, message: "Attach your invoice" },
    };

    it.each([
      { name: "there are no files", files: [] },
      { name: "the only file has no name", files: [nameless] },
    ])("fails when $name", ({ files }) => {
      expect(validate(rules, files).errorsState.required).toEqual({
        type: "valueMissing",
        result: Invalid,
        message: "Attach your invoice",
      });
    });

    it.each([
      { name: "one file", files: [invoice] },
      { name: "several files", files: [invoice, photo] },
      { name: "a file with no content", files: [new File([], "empty.txt")] },
    ])("passes with $name", ({ files }) => {
      expect(validate(rules, files).errorsState.required?.result).toBe(Valid);
    });

    it("accepts an empty field when its parameter is false", () => {
      const { errorsState } = validate({ required: { parameter: false } }, []);
      expect(errorsState.required?.result).toBe(Valid);
    });
  });

  describe("accept", () => {
    const check = ({ accept, files }: { accept: string; files: readonly File[] }) =>
      validate({ accept: { parameter: accept } }, files).errorsState.accept?.result;

    it("reports a file that is not accepted with its message", () => {
      expect(validate({ accept: { parameter: "image/*", message: "Only images" } }, [invoice]).errorsState.accept).toEqual({
        type: "typeMismatch",
        result: Invalid,
        message: "Only images",
      });
    });

    it.each([
      { accept: "application/pdf", accepted: invoice, rejected: photo },
      { accept: "image/*", accepted: photo, rejected: invoice },
      { accept: ".pdf", accepted: invoice, rejected: photo },
    ])("$accept accepts $accepted.name and rejects $rejected.name", ({ accept, accepted, rejected }) => {
      expect(check({ accept, files: [accepted] })).toBe(Valid);
      expect(check({ accept, files: [rejected] })).toBe(Invalid);
    });

    it("accepts a file that matches any item of the list", () => {
      const accept = "image/*, .pdf";
      expect(check({ accept, files: [photo] })).toBe(Valid);
      expect(check({ accept, files: [invoice] })).toBe(Valid);
      expect(check({ accept, files: [notes] })).toBe(Invalid);
    });

    it("fails when only some of the files are accepted", () => {
      expect(check({ accept: "image/*", files: [photo, invoice] })).toBe(Invalid);
    });

    it("ignores upper and lower case", () => {
      expect(check({ accept: ".pdf", files: [file("INVOICE.PDF")] })).toBe(Valid);
      expect(check({ accept: "IMAGE/PNG", files: [photo] })).toBe(Valid);
      expect(check({ accept: "IMAGE/*", files: [photo] })).toBe(Valid);
    });

    it("looks only at the end of the name for an extension", () => {
      expect(check({ accept: ".pdf", files: [file("invoice.pdf.exe")] })).toBe(Invalid);
      expect(check({ accept: ".pdf", files: [file("mypdf")] })).toBe(Invalid);
    });

    it("can only match by extension when the browser does not know the file's type", () => {
      const unknownType = file("photo.png", "");
      expect(check({ accept: ".png", files: [unknownType] })).toBe(Valid);
      expect(check({ accept: "image/*", files: [unknownType] })).toBe(Invalid);
    });

    it.each([
      { accept: "pdf", reason: "the dot is missing" },
      { accept: "image/*, pdf", reason: "one item of the list is wrong" },
      { accept: "image/* .pdf", reason: "the comma is missing" },
      { accept: "image/*,", reason: "the last item is empty" },
      { accept: "", reason: "it is empty" },
      { accept: ".", reason: "the extension is empty" },
      { accept: "image/", reason: "the type is incomplete" },
      { accept: "*/*", reason: "to accept every file, leave the rule out" },
    ])("throws InvalidAcceptError for $accept: $reason", ({ accept }) => {
      expect(() => check({ accept, files: [photo] })).toThrow(InvalidAcceptError);
      expect(() => check({ accept, files: [photo] })).toThrow(expect.objectContaining({ accept }));
    });

    it("throws InvalidAcceptError even if the field is empty", () => {
      expect(() => check({ accept: "pdf", files: [] })).toThrow(InvalidAcceptError);
    });

    it.each([
      { accept: ".tar.gz", accepted: file("backup.tar.gz", "application/gzip") },
      { accept: "image/svg+xml", accepted: file("logo.svg", "image/svg+xml") },
      { accept: "application/vnd.ms-excel", accepted: file("budget.xls", "application/vnd.ms-excel") },
    ])("allows less common items such as $accept", ({ accept, accepted }) => {
      expect(check({ accept, files: [accepted] })).toBe(Valid);
    });
  });

  describe("pattern", () => {
    const check = ({ pattern, files }: { pattern: string; files: readonly File[] }) =>
      validate({ pattern: { parameter: pattern } }, files).errorsState.pattern?.result;

    it("reports a name that does not match with its message", () => {
      expect(
        validate({ pattern: { parameter: "invoice.*", message: "Name it invoice" } }, [photo]).errorsState.pattern,
      ).toEqual({
        type: "patternMismatch",
        result: Invalid,
        message: "Name it invoice",
      });
    });

    it("must match the whole name, extension included", () => {
      expect(check({ pattern: "invoice\\.pdf", files: [invoice] })).toBe(Valid);
      expect(check({ pattern: "invoice", files: [invoice] })).toBe(Invalid);
    });

    it("fails when only some of the names match", () => {
      expect(check({ pattern: "invoice.*", files: [invoice, file("invoice-2.pdf")] })).toBe(Valid);
      expect(check({ pattern: "invoice.*", files: [invoice, photo] })).toBe(Invalid);
    });

    it.each([
      { name: "with a file", files: [invoice] },
      { name: "even if the field is empty", files: [] },
    ])("throws InvalidPatternError when it is not a regular expression, $name", ({ files }) => {
      expect(() => check({ pattern: "[0-9", files })).toThrow(InvalidPatternError);
      expect(() => check({ pattern: "[0-9", files })).toThrow(expect.objectContaining({ pattern: "[0-9" }));
    });
  });

  it("has nothing to check without rules", () => {
    expect(validate({}, [invoice])).toEqual({ result: NotApplicable, errorsState: {} });
  });

  describe("empty field", () => {
    it.each([
      { name: "no files", files: [] },
      { name: "a file with no name", files: [nameless] },
    ])("passes when it is optional: every rule is NotApplicable ($name)", ({ files }) => {
      const { required: _required, ...optionalRules } = allRules;
      const { result, errorsState } = validate(optionalRules, files);
      expect(result).toBe(NotApplicable);
      expect(Object.values(errorsState).map((error) => error.result)).toEqual(Array(2).fill(NotApplicable));
    });

    it("reports only `required` when it is required", () => {
      const { result, errorsState } = validate(allRules, []);
      expect(result).toBe(Invalid);
      expect(errorsState.required?.result).toBe(Invalid);
      expect(errorsState.accept?.result).toBe(NotApplicable);
      expect(errorsState.pattern?.result).toBe(NotApplicable);
    });
  });

  it.each([
    { name: "an empty field", files: [] },
    { name: "a file that breaks the rules", files: [invoice] },
  ])("validates nothing when it is disabled: $name", ({ files }) => {
    const { result, errorsState } = validate(allRules, files, disabled);
    expect(result).toBe(NotApplicable);
    expect(Object.values(errorsState).map((error) => error.result)).toEqual(Array(3).fill(NotApplicable));
  });
});
