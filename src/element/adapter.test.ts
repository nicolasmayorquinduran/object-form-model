import { describe, expect, it, vi } from "vitest";
import { ElementAdapter, type ElementHandle } from "./adapter.js";
import type { InputSnapshot, SelectSnapshot } from "./snapshots.js";

const inputSnapshot = (changes: Partial<InputSnapshot> = {}): InputSnapshot => ({
  disabled: false,
  type: "text",
  value: "ada",
  badInput: false,
  checked: false,
  files: [],
  ...changes,
});

const fakeHandle = () => ({ focus: vi.fn<ElementHandle["focus"]>(), blur: vi.fn<ElementHandle["blur"]>() });

describe("ElementAdapter", () => {
  describe("snapshot", () => {
    it("holds the element's state as it was read", () => {
      const adapter = new ElementAdapter(inputSnapshot({ value: "ada", disabled: true }));
      expect(adapter.snapshot).toEqual(inputSnapshot({ value: "ada", disabled: true }));
    });

    it("does not change when the object it was created from changes", () => {
      const source = { ...inputSnapshot({ value: "ada" }) };
      const adapter = new ElementAdapter<InputSnapshot>(source);
      Object.assign(source, { value: "grace" });
      expect(adapter.snapshot.value).toBe("ada");
    });

    it("cannot be changed", () => {
      const adapter = new ElementAdapter(inputSnapshot({ value: "ada" }));
      expect(() => Object.assign(adapter.snapshot, { value: "grace" })).toThrow(TypeError);
      expect(adapter.snapshot.value).toBe("ada");
    });

    it("protects a select's options too", () => {
      const red = { value: "red", selected: false, disabled: false };
      const options = [red];
      const adapter = new ElementAdapter<SelectSnapshot>({ disabled: false, multiple: false, options });

      red.selected = true;
      options.push({ value: "green", selected: true, disabled: false });
      expect(adapter.snapshot.options).toEqual([{ value: "red", selected: false, disabled: false }]);

      expect(() => Object.assign(adapter.snapshot.options[0]!, { selected: true })).toThrow(TypeError);
      expect(() => (adapter.snapshot.options as unknown[]).push(red)).toThrow(TypeError);
    });

    it("protects the list of files, but keeps the same File instances", () => {
      const invoice = new File(["content"], "invoice.pdf");
      const files = [invoice];
      const adapter = new ElementAdapter(inputSnapshot({ type: "file", files }));

      files.push(new File(["content"], "photo.png"));
      expect(adapter.snapshot.files).toHaveLength(1);
      expect(adapter.snapshot.files[0]).toBe(invoice);

      expect(() => (adapter.snapshot.files as File[]).push(invoice)).toThrow(TypeError);
    });
  });

  describe("with", () => {
    it("returns a new adapter with the changes, and leaves the original as it was", () => {
      const original = new ElementAdapter(inputSnapshot({ value: "ada", disabled: true }));
      const changed = original.with({ value: "grace" });
      expect(changed).not.toBe(original);
      expect(changed.snapshot).toEqual(inputSnapshot({ value: "grace", disabled: true }));
      expect(original.snapshot.value).toBe("ada");
    });

    it("returns an adapter that cannot be changed either", () => {
      const changed = new ElementAdapter(inputSnapshot()).with({ value: "grace" });
      expect(() => Object.assign(changed.snapshot, { value: "ada" })).toThrow(TypeError);
    });

    it("keeps the handle, so the new adapter still reaches the element", () => {
      const handle = fakeHandle();
      const changed = new ElementAdapter(inputSnapshot(), handle).with({ value: "grace" });
      expect(changed.focus()).toBe(true);
      expect(handle.focus).toHaveBeenCalledOnce();
    });
  });

  describe("focus", () => {
    it("focuses the element with the given options, and returns true", () => {
      const handle = fakeHandle();
      const adapter = new ElementAdapter(inputSnapshot(), handle);
      expect(adapter.focus({ preventScroll: true })).toBe(true);
      expect(handle.focus).toHaveBeenCalledOnce();
      expect(handle.focus).toHaveBeenCalledWith({ preventScroll: true });
      expect(handle.blur).not.toHaveBeenCalled();
    });

    it("returns false when there is no element", () => {
      expect(new ElementAdapter(inputSnapshot()).focus()).toBe(false);
    });
  });

  describe("blur", () => {
    it("takes the focus away from the element", () => {
      const handle = fakeHandle();
      new ElementAdapter(inputSnapshot(), handle).blur();
      expect(handle.blur).toHaveBeenCalledOnce();
      expect(handle.focus).not.toHaveBeenCalled();
    });

    it("does nothing when there is no element", () => {
      expect(() => new ElementAdapter(inputSnapshot()).blur()).not.toThrow();
    });
  });
});
