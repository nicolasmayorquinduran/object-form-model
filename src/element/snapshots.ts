/**
 * Frozen copies of an element's state, one shape per tag. Framework adapters build them by reading
 * the element once; the library never reads a live element.
 */
export interface ElementSnapshotBase {
  readonly disabled: boolean;
}

/** Every input type shares this shape; each kind's control reads only the properties it needs. */
export interface InputSnapshot extends ElementSnapshotBase {
  /** The `type` attribute, checked against the field's declared kind. */
  readonly type: string;
  readonly value: string;
  /** From `element.validity.badInput`. */
  readonly badInput: boolean;
  readonly checked: boolean;
  readonly files: readonly File[];
}

export interface TextareaSnapshot extends ElementSnapshotBase {
  readonly value: string;
}

export interface OptionSnapshot {
  readonly value: string;
  readonly selected: boolean;
  readonly disabled: boolean;
}

export interface SelectSnapshot extends ElementSnapshotBase {
  /** Checked against the field's declared kind (`select` or `select:multiple`). */
  readonly multiple: boolean;
  readonly options: readonly OptionSnapshot[];
}

export type ElementSnapshot = InputSnapshot | TextareaSnapshot | SelectSnapshot;

export interface SnapshotForTag {
  readonly input: InputSnapshot;
  readonly textarea: TextareaSnapshot;
  readonly select: SelectSnapshot;
}
