/** Kind of a field, declared in its config. A closed set: the `kinds` list (src/kind/registry.ts) covers every member. */
export enum ElementKind {
  // Text inputs
  Text = "input:text",
  Search = "input:search",
  Password = "input:password",
  Hidden = "input:hidden",
  Email = "input:email",
  Url = "input:url",
  Tel = "input:tel",

  Textarea = "textarea",

  // Numbers
  Number = "input:number",
  Range = "input:range",

  // Time
  Date = "input:date",
  Time = "input:time",
  DatetimeLocal = "input:datetime-local",
  Month = "input:month",
  Week = "input:week",

  Color = "input:color",
  Checkbox = "input:checkbox",
  File = "input:file",

  // Selects
  Select = "select",
  SelectMultiple = "select:multiple",

  /** Several `<input>` elements that share a `name` and form one field, like the browser's RadioNodeList. */
  RadioGroup = "group:radio",
}

/** Inputs whose value is free text. tel has no built-in format check, matching the browser. */
export type TextInputKind =
  | ElementKind.Text
  | ElementKind.Search
  | ElementKind.Password
  | ElementKind.Hidden
  | ElementKind.Email
  | ElementKind.Url
  | ElementKind.Tel;

export type NumberKind = ElementKind.Number | ElementKind.Range;

export type TimeKind = ElementKind.Date | ElementKind.Time | ElementKind.DatetimeLocal | ElementKind.Month | ElementKind.Week;

export type SelectKind = ElementKind.Select | ElementKind.SelectMultiple;

/** Several `<input>` elements that share a `name` and form one field, like the browser's RadioNodeList. */
export type GroupKind = ElementKind.RadioGroup;

/** Kinds that an array field can repeat. A radio group already is several elements with a single value. */
export type ItemKind = Exclude<ElementKind, GroupKind>;

// Value families: they decide what `setControlValue`/`patchControlValue` accept and how emptiness is defined.
export type ValueKind = TextInputKind | ElementKind.Textarea | NumberKind | TimeKind | ElementKind.Color;
export type CheckedKind = ElementKind.Checkbox;
export type FilesKind = ElementKind.File;
export type OptionsKind = SelectKind | GroupKind;

/** HTML tag that a framework adapter reads. Groups are read one `<input>` at a time. */
export type ElementTag = "input" | "textarea" | "select";
