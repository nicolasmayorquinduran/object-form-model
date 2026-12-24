import type { ElementSnapshot, InputSnapshot, SelectSnapshot, TextareaSnapshot } from "./snapshots.js";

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
  /** A frozen copy: changing the object it was created from does nothing. */
  readonly snapshot: Snapshot;

  constructor(
    snapshot: Snapshot,
    private readonly handle?: ElementHandle,
  ) {
    this.snapshot = freezeCopy(snapshot);
  }

  /** Whether it reaches a live element. */
  get hasElement(): boolean {
    return this.handle !== undefined;
  }

  /** A new adapter with `changes` applied to its snapshot. It keeps the same handle. */
  with(changes: Partial<Snapshot>): ElementAdapter<Snapshot> {
    return new ElementAdapter({ ...this.snapshot, ...changes }, this.handle);
  }

  /** The same snapshot, without the handle: its element was unmounted. */
  withoutElement(): ElementAdapter<Snapshot> {
    return new ElementAdapter(this.snapshot);
  }

  /** Command: delegates to the handle. Without one it does nothing and returns `false`. */
  focus(options?: FocusOptions): boolean {
    this.handle?.focus(options);
    return this.hasElement;
  }

  /** Command: delegates to the handle. Does nothing without one. */
  blur(): void {
    this.handle?.blur();
  }
}

/** Copies the snapshot, its lists and its options. Files are kept: they can't change. */
function freezeCopy<Snapshot extends ElementSnapshot>(snapshot: Snapshot): Snapshot {
  const lists = {
    ...("files" in snapshot && { files: Object.freeze([...snapshot.files]) }),
    ...("options" in snapshot && { options: Object.freeze(snapshot.options.map((option) => Object.freeze({ ...option }))) }),
  };
  return Object.freeze({ ...snapshot, ...lists } as Snapshot);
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
