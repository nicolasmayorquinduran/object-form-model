/** Inputs whose value is free text. tel has no built-in format check, matching the browser. */
export type TextInputKind =
  | "input:text"
  | "input:search"
  | "input:password"
  | "input:hidden"
  | "input:email"
  | "input:url"
  | "input:tel";

export type NumberKind = "input:number" | "input:range";

export type TimeKind = "input:date" | "input:time" | "input:datetime-local" | "input:month" | "input:week";

export type SelectKind = "select" | "select:multiple";

/** Several `<input>` elements that share a `name` and form one field, like the browser's RadioNodeList. */
export type GroupKind = "group:radio" | "group:checkbox";

/** Kind of a field, declared in its config. A closed set: the kind registry covers every member. */
export type ElementKind =
  | TextInputKind
  | "textarea"
  | NumberKind
  | TimeKind
  | "input:color"
  | "input:checkbox"
  | "input:file"
  | SelectKind
  | GroupKind;

// Value families: they decide what `setValue`/`patchValue` accept and how emptiness is defined.
export type ValueKind = TextInputKind | "textarea" | NumberKind | TimeKind | "input:color";
export type CheckedKind = "input:checkbox";
export type FilesKind = "input:file";
export type OptionsKind = SelectKind | GroupKind;

/** HTML tag that a framework adapter reads. Groups are read one `<input>` at a time. */
export type ElementTag = "input" | "textarea" | "select";

export type TagFor<Kind extends ElementKind> = Kind extends "textarea"
  ? "textarea"
  : Kind extends SelectKind
    ? "select"
    : "input";
