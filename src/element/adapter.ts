import type { ElementSnapshot, InputSnapshot, SelectSnapshot, TextareaSnapshot } from "./snapshots";

/**
 * Framework features that the form keeps through an adapter. The framework implements it
 * (for example `focus: (o) => ref.current?.focus(o)`). Used only for imperative commands.
 */
export interface ElementHandle {
  focus(options?: FocusOptions): void;
  blur(): void;
}

/**
 * Immutable adapter: a frozen snapshot plus an optional handle to the live element. Provided by
 * the core; framework packages only build snapshots and handles. An adapter without a handle
 * holds a value that no element has been given for yet (for example after `setControlValue` before
 * the first render).
 */
export class ElementAdapter<Snapshot extends ElementSnapshot> {
  constructor(
    readonly snapshot: Snapshot,
    private readonly handle?: ElementHandle,
  ) {}

  /** A new adapter with `changes` applied to its snapshot. It keeps the same handle. */
  with(changes: Partial<Snapshot>): ElementAdapter<Snapshot> {
    return new ElementAdapter({ ...this.snapshot, ...changes }, this.handle);
  }

  /** Command: delegates to the handle. Without one it does nothing and returns `false`. */
  focus(_options?: FocusOptions): boolean {
    throw new Error("Not implemented");
  }

  /** Command: delegates to the handle. Does nothing without one. */
  blur(): void {
    throw new Error("Not implemented");
  }
}

export type InputAdapter = ElementAdapter<InputSnapshot>;
export type TextareaAdapter = ElementAdapter<TextareaSnapshot>;
export type SelectAdapter = ElementAdapter<SelectSnapshot>;

/** The element type a framework uses for each tag (for example `{ input: HTMLInputElement; ... }`). */
export interface ElementsByTag {
  readonly input: unknown;
  readonly textarea: unknown;
  readonly select: unknown;
}

/** Supplied by a framework package: one reader per tag, turning its element into an adapter. */
export interface FrameworkAdapters<Elements extends ElementsByTag> {
  input(element: Elements["input"]): InputAdapter;
  textarea(element: Elements["textarea"]): TextareaAdapter;
  select(element: Elements["select"]): SelectAdapter;
}
