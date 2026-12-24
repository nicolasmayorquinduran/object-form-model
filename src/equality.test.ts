import { describe, expect, it } from "vitest";
import { deepEqual } from "./equality.js";

describe("deepEqual", () => {
  const photo = new File(["a"], "photo.png");

  it.each([
    { name: "NaN", a: NaN, b: NaN },
    { name: "nested objects and lists", a: { x: [1, { y: "a" }] }, b: { x: [1, { y: "a" }] } },
    { name: "empty lists", a: [], b: [] },
    { name: "maps", a: new Map([["x", [1]]]), b: new Map([["x", [1]]]) },
    { name: "dates", a: new Date(5), b: new Date(5) },
    { name: "the same file in two lists", a: [photo], b: [photo] },
  ])("equal: $name", ({ a, b }) => {
    expect(deepEqual(a, b)).toBe(true);
  });

  it.each([
    { name: "another value", a: { x: 1 }, b: { x: 2 } },
    { name: "a missing key", a: { x: undefined }, b: { y: undefined } },
    { name: "another order in a list", a: [1, 2], b: [2, 1] },
    { name: "a list and an object", a: [], b: {} },
    { name: "maps with other values", a: new Map([["x", 1]]), b: new Map([["x", 2]]) },
    { name: "two files that look the same", a: photo, b: new File(["a"], "photo.png") },
    { name: "two functions that look the same", a: () => 1, b: () => 1 },
    { name: "null and an object", a: null, b: {} },
  ])("different: $name", ({ a, b }) => {
    expect(deepEqual(a, b)).toBe(false);
  });
});
