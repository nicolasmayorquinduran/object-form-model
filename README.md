# @developing-out-of-curiosity-ts/object-form-model

> Framework-agnostic TypeScript library for form state, validation, and payload construction.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## Overview

`object-form-model` keeps form state, validation rules and payload construction in a pure TypeScript layer that knows nothing about the DOM or about any framework. A framework integration (React, Vue, Svelte, plain DOM) gives the library snapshots of its elements and renders the immutable state it gets back.

The library follows the browser's model: validation rules belong to the element kind, empty optional fields pass, and disabled fields are not validated. Every field is typed end to end, from its config through to the payload DTO.

> **Not a security layer.** Client-side validation can always be bypassed. Definitive validation and authorization belong on the server. This library solves user experience, state predictability, and end-to-end type safety.

---

## Installation

```bash
npm install @developing-out-of-curiosity-ts/object-form-model
```

---

## Architecture

### Boundary

The library only takes elements in and gives immutable state out. It never reads a live element, never writes to one, and never detects mounting. The framework keeps controls in sync with its elements and decides how to render the state.

```
framework event ──▶ adapter (frozen snapshot) ──▶ TypedForm / FormControl recalculate ──▶ new immutable state ──▶ framework renders
```

### One field, end to end

```
element ─▶ adapters[tag](element) ─▶ ElementAdapter { snapshot, handle }      (framework package)
        ─▶ FormControl subclass for the kind ─▶ ValidatorInput                (core)
        ─▶ ValidationsTemplate.validate(input, { disabled }) + custom validators
        ─▶ toPayload(input) ─▶ Payload[K]                                     (TypedForm.getPayload)
```

### Responsibilities

| Layer | Knows about | Responsible for |
|---|---|---|
| **Framework package** | its own elements | one reader per tag (`input`, `textarea`, `select`) that builds a snapshot and an `ElementHandle`; calling `updateField` / `removeElement`; rendering from the control's state and `attributes` |
| **`kindRegistry`** (core, closed) | element kinds | mapping each kind to its tag, its `FormControl` subclass and its validation set |
| **`FormControl`** (core) | one field's kind | building the `ValidatorInput`, normalizing rules, field state (touched, focused, initial value) |
| **`ValidationsTemplate`** (core) | one value family | evaluating rules against a `ValidatorInput` |
| **`TypedForm`** (core) | `Payload` | creating controls, combining their state, cross-field revalidation, building the payload |

### Conventions

- **Immutability.** Every state change returns a new instance, or the same instance when nothing changed, so frameworks can detect changes by reference. A new form reuses every control that didn't change.
- **State changes vs commands.** State changes (`markFocused`, `setValue`…) return a new instance. Commands (`focusField`, `focusFirstInvalid`) return `void` and act through the adapter's handle.
- **No `any`.** Every field's rules, values and element type are checked by the compiler.

---

## Quick start

```ts
import { createTypedForm, ValidationResultEnum } from "@developing-out-of-curiosity-ts/object-form-model";
import { reactAdapters, type ReactElements } from "some-react-integration"; // framework package

interface User {
  age: number;
  email: string;
  role?: string;
  password: string;
  confirmPassword: string;
}

const form = createTypedForm<User, ReactElements>()({
  adapters: reactAdapters,
  fields: {
    age: {
      kind: "input:number",
      toPayload: (i) => i.valueAsNumber,
      rules: { required: { value: true }, min: { value: 18, message: "Adults only" } },
    },
    email: {
      kind: "input:email",
      toPayload: (i) => i.valueAsText,
      rules: { required: { value: true }, type: { message: "Invalid email" } },
    },
    role: {
      kind: "select",
      canDisable: true, // allowed because User["role"] accepts undefined
      toPayload: (i) => i.valueAsArray.selected[0],
    },
    password: {
      kind: "input:password",
      toPayload: (i) => i.valueAsText,
      rules: { required: { value: true }, minLength: { value: 8 } },
    },
    confirmPassword: {
      kind: "input:password",
      toPayload: (i) => i.valueAsText,
      validators: [{
        name: "matchesPassword",
        dependsOn: ["password"],
        validate: (input, { password }) =>
          input.valueAsText === password ? ValidationResultEnum.Valid : ValidationResultEnum.Invalid,
        message: "Passwords don't match",
      }],
    },
  },
});

// In an event handler
const next = form.updateField("age", inputElement); // a new form; `form` is unchanged
next.controls.age.validationState.isValid;          // ValidationResultEnum
next.getPayload();                                  // User | undefined
```

`createTypedForm<Payload, Elements>()(config)` is split in two calls so that `Payload` and `Elements` are given explicitly while the field kinds are inferred from the config. Each field's `kind` then narrows its `rules`, `setValue` values and `updateField` element type.

---

## Core concepts

### Element kinds

Each field declares its `kind`. The set of kinds is closed.

| Kind | Tag read | Value family | Validation set |
|---|---|---|---|
| `input:text`, `input:search`, `input:password`, `input:hidden`, `input:tel`, `textarea` | input / textarea | value | `TextValidations` |
| `input:email`, `input:url` | input | value | `EmailValidations`, `UrlValidations` |
| `input:number`, `input:range` | input | value | `NumberValidations` |
| `input:date`, `input:time`, `input:datetime-local`, `input:month`, `input:week` | input | value | `TimeValidations` |
| `input:color` | input | value | `ColorValidations` |
| `input:checkbox` (single) | input | checked | `BooleanValidations` |
| `input:file` | input | files | `FileValidations` |
| `select` | select | options | `SingleOptionValidations` |
| `select:multiple` | select | options | `MultipleOptionValidations` |
| `group:radio` | input (one per option) | options | `SingleOptionValidations` |
| `group:checkbox` | input (one per option) | options | `MultipleOptionValidations` |

If a snapshot's `type` (or a select's `multiple`) doesn't match the declared kind, `updateField` throws.

### Field config

```ts
interface FieldConfig<Payload, K, Kind> {
  kind: Kind;
  toPayload(input: ValidatorInput): Payload[K];      // required: converts the input to the DTO's type
  rules?: RulesFor<Kind>;                            // only the rules of this kind's validation set
  validators?: CustomValidator<Payload, K>[];        // custom and cross-field rules
  canDisable?: boolean;                              // only when Payload[K] accepts undefined
}
```

`toPayload` is required because two fields of the same kind can map to different types (an `input:date` can become a `Date` or an ISO string). Each rule is `{ value, message? }`. Built-in checks only take `{ message? }`.

### Values

Values go into a control in the same shape the element holds, by value family:

| Family | `setValue` / `patchValue` / `initialValue` |
|---|---|
| value | `{ value: string }` |
| checked | `{ checked: boolean }` |
| files | `{ files: readonly File[] }` (a browser can't show these files in the input; the framework decides how to handle that) |
| options | `{ selected: readonly string[] }` |

- **`initialValue` is inferred.** It's whatever `patchValue` last set. If `patchValue` was never called, it's the first snapshot taken from the element.
- **`hasChanged`** compares the current value with `initialValue` (shallow comparison).
- **`reset()`** restores `initialValue` and clears `isTouched`.

### `ValidatorInput`

The normalized, read-only view of a field that validators and `toPayload` read. Each kind's control builds it from its snapshot, so a value that came from the DOM and one set with `setValue` validate the same way.

```ts
interface ValidatorInput {
  readonly valueAsText: string;
  readonly valueAsNumber: number;      // time kinds: milliseconds, or a count of months for `month`
  readonly valueAsDate: Date | null;
  readonly badInput: boolean;          // unparseable text typed by the user; counts as a value
  readonly checked: boolean;
  readonly files: readonly File[];
  readonly valueAsArray: { readonly selected: readonly string[]; readonly available: readonly string[] };
}
```

### Element adapters

The core provides one concrete, immutable `ElementAdapter`: a frozen snapshot plus an optional `ElementHandle`. Framework packages don't subclass anything. They supply one reader per tag:

```ts
interface FrameworkAdapters<Elements> {
  input(element: Elements["input"]): InputAdapter;
  textarea(element: Elements["textarea"]): TextareaAdapter;
  select(element: Elements["select"]): SelectAdapter;
}
```

`ElementHandle` (`focus`, `blur`) is how the form keeps framework features for imperative commands. Snapshots are per tag:

| Snapshot | Properties |
|---|---|
| `InputSnapshot` | `disabled`, `type`, `value`, `badInput`, `checked`, `files` |
| `TextareaSnapshot` | `disabled`, `value` |
| `SelectSnapshot` | `disabled`, `multiple`, `options: { value, selected, disabled }[]` |

### Groups

A radio or checkbox group is several `<input>`s that share a `name`, like the browser's `RadioNodeList`. The group control holds one adapter per option:

- Options are **matched by `value`**. An unknown value adds an option.
- A **radio group** keeps a single option checked: when an option arrives checked, the others become unchecked (the browser fires no event on the radio that gets unchecked).
- When an option unmounts, the framework calls **`removeElement(field, element)`**.
- `focusElement` goes to the checked option, or else to the first enabled one.
- Disabled options are left out of `available`. The group is disabled when every option is.

### `FormControl<Kind>`

The immutable state of one field. It doesn't know about `Payload`.

| Member | Description |
|---|---|
| `name`, `kind` | the payload key and the declared kind |
| `input` | the `ValidatorInput` built from the snapshot |
| `validationState` | `{ isValid, errorsState, customErrors }` |
| `value`, `initialValue`, `hasChanged` | see [Values](#values) |
| `isTouched`, `isFocused`, `isDisabled` | interaction state, plus `disabled` from the snapshot |
| `attributes` | `{ name, type, multiple, required, minLength, … }` as plain data, for framework hooks to spread |
| `update(adapter)` | takes a new snapshot |
| `removeElement(adapter?)` | the element unmounted: a group drops that option, other kinds keep their value |
| `setValue(value)` / `patchValue(value)` / `reset()` | see [Values](#values) |
| `markFocused()` / `markBlurred()` / `markTouched()` | interaction state changes (`markBlurred` also touches the field) |
| `withDependencies(values)` | new values for the cross-field dependencies (called by the form) |
| `focusElement(options?)` | command |

### `TypedForm`

| Member | Description |
|---|---|
| `isValid` | `ValidationResultEnum` combining every field |
| `isTouched`, `hasChanged` | `true` when at least one field is |
| `controls` | one control per field, typed by its kind |
| `getPayload()` | the complete `Payload`; `undefined` only when `isValid` is `Invalid` |
| `getPartialPayload()` | always an object; invalid and disabled fields are `undefined` |
| `updateField(field, element)` | reads the element with its tag's adapter and updates that control |
| `removeElement(field, element?)` | the framework unmounted an element |
| `markFocused(field)` / `markBlurred(field)` / `markTouched(field)` / `markAllTouched()` | interaction state changes |
| `setValue(values)` / `patchValue(values)` / `reset()` | values per field, typed by kind |
| `focusField(field)` / `focusFirstInvalid()` | commands, in the order of `fields` |

Submitting is out of scope: the app or framework sends `getPayload()` however it wants.

---

## Validation

### Results

| `ValidationResultEnum` | Meaning |
|---|---|
| `Valid` | evaluated and passed |
| `Invalid` | evaluated and failed |
| `NotApplicable` | doesn't apply now: the field is disabled, or it's empty and the rule isn't `required` |
| `Undefined` | nothing was configured |

Results combine with the precedence **`Invalid > Valid > NotApplicable > Undefined`**, both when a control combines its rules and when the form combines its fields. `NotApplicable` and `Undefined` count as passing.

### Browser semantics

1. **Disabled** fields aren't validated (`NotApplicable`), don't block the form, and are `undefined` in the payload. A field can only be disabled if it declares `canDisable: true`, which compiles only when its payload type accepts `undefined`. Otherwise `updateField` throws.
2. **`required` is always evaluated.**
3. **Empty optional fields pass.** When a field is empty, every rule except `required` is `NotApplicable`, built-in checks included.
4. **No field is ever excluded.** A field that isn't rendered is still validated against its stored value. For fields that are only sometimes required, use a custom validator with `dependsOn`.

A field is **empty** when:

| Family | Empty when |
|---|---|
| value | `valueAsText === ""` and not `badInput` |
| checked | `checked === false` |
| files | there are no files, or none of the files has a name |
| options | nothing is selected |

`errorsState` contains only configured rules and built-in checks.

### Built-in `type` checks

The element kind implies these checks, as in the browser. They always run (unless the field is empty or disabled), and only their message is configurable: `rules: { type: { message: "…" } }`.

| Set | Built-in check |
|---|---|
| Email | the browser's "valid email address" check (WHATWG), not RFC 5322 |
| Url | the value parses as an absolute URL |
| Number, Time | `!badInput` |
| Color | `#rrggbb` |
| SingleOption, MultipleOption | every selected value is in `available` |
| Text (including tel), Boolean, File | none |

### Rules by set

#### `TextValidations` — text, search, password, hidden, tel, textarea

| Rule | Valid when… |
|---|---|
| `required` | not empty |
| `minLength` / `maxLength` | `valueAsText.length` is within the bound |
| `pattern` | the whole `valueAsText` matches |

#### `EmailValidations`, `UrlValidations`

The text rules (including `pattern`, as in the browser) plus the built-in `type` check.

#### `NumberValidations` — number, range

Range validates exactly like number. It doesn't correct values the way the browser's slider does.

| Rule | Valid when… |
|---|---|
| `required` | not empty |
| `min` / `max` (`number`) | `valueAsNumber` is within the bound |
| `step` (`number`) | `(value - base) / step` is within `1e-9` of a whole number; `base = min ?? 0`. Checked only when configured. |
| `pattern` | `valueAsText` matches |
| `type` (built in) | `!badInput` |

#### `TimeValidations` — date, time, datetime-local, month, week

Limits are written as strings in the input's own HTML format (`"2024-01-31"`, `"08:30"`, `"2024-01-31T08:30"`, `"2024-01"`, `"2024-W05"`). `step` is in the kind's unit: days for date, seconds for time and datetime-local, months for month, weeks for week. The time control converts the value and the limits into the same unit (milliseconds, or months for `month`), so a single set compares `valueAsNumber` for every time kind.

| Rule | Valid when… |
|---|---|
| `required` | not empty |
| `min` / `max` | `valueAsNumber` is within the bound. For `time`, `min > max` is an overnight range: valid when `value >= min` **or** `value <= max`. |
| `step` | aligned to the step from `min`. Checked only when configured. |
| `type` (built in) | `!badInput` |

#### `BooleanValidations` — single checkbox

| Rule | Valid when… |
|---|---|
| `required` | `checked === true` |

#### `FileValidations`

| Rule | Valid when… |
|---|---|
| `required` | not empty |
| `accept` | every file's MIME type or extension matches (same syntax as the HTML attribute; the browser only uses it to filter the file picker) |
| `pattern` | every file name matches |

#### `ColorValidations`

| Rule | Valid when… |
|---|---|
| `required` | not empty |
| `pattern` | `valueAsText` matches |
| `type` (built in) | `#rrggbb` |

#### `SingleOptionValidations` — select, group:radio

| Rule | Valid when… |
|---|---|
| `required` | something is selected (a selected placeholder option with `value=""` counts as nothing) |
| `type` (built in) | every selected value is in `available` |

#### `MultipleOptionValidations` — select:multiple, group:checkbox

| Rule | Valid when… |
|---|---|
| `required` | something is selected |
| `minLength` / `maxLength` | the number of selected items is within the bound |
| `type` (built in) | every selected value is in `available` |

### Custom and cross-field validators

```ts
interface CustomValidator<Payload, K> {
  name: string;                                  // key in the control's customErrors
  dependsOn?: Exclude<keyof Payload, K>[];
  validate(input: ValidatorInput, deps: { [D]?: Payload[D] }): ValidationResultEnum;
  message?: string;
}
```

- They return the enum, so a rule can say "doesn't apply right now" (`NotApplicable`).
- They **run even when the field is empty**, which makes conditionally required fields possible. They're `NotApplicable` when the field is disabled.
- Each dependency receives the other field's payload value (`toPayload(input)`), **even when that field is invalid**. It's `undefined` only when that field is disabled.
- Their results go into `customErrors`, with `type: "customError"` (the browser's `ValidityState` key for custom checks).
- The form keeps a reverse dependency index and calls `withDependencies` on every dependent field after any value change. Cycles are safe: dependencies are values, not validation results, so a change only goes one step.

A conditionally required field:

```ts
company: {
  kind: "input:text",
  toPayload: (i) => i.valueAsText || undefined,   // Payload: company?: string
  validators: [{
    name: "requiredForBusiness",
    dependsOn: ["isBusiness"],
    validate: (input, { isBusiness }) =>
      !isBusiness ? ValidationResultEnum.NotApplicable
      : input.valueAsText !== "" ? ValidationResultEnum.Valid : ValidationResultEnum.Invalid,
  }],
},
```

Async validators and form-level validators are out of scope for v1. A form-level rule can be written as a field validator with `dependsOn`.

---

## Writing a framework integration

A framework package supplies a reader per tag, then calls the form from its event handlers.

```ts
import { ElementAdapter, type FrameworkAdapters } from "@developing-out-of-curiosity-ts/object-form-model";

const handle = (el: HTMLElement) => ({ focus: (o?: FocusOptions) => el.focus(o), blur: () => el.blur() });

export const domAdapters: FrameworkAdapters<{
  input: HTMLInputElement; textarea: HTMLTextAreaElement; select: HTMLSelectElement;
}> = {
  input: (el) => new ElementAdapter({
    disabled: el.disabled, type: el.type, value: el.value,
    badInput: el.validity.badInput, checked: el.checked, files: [...(el.files ?? [])],
  }, handle(el)),
  textarea: (el) => new ElementAdapter({ disabled: el.disabled, value: el.value }, handle(el)),
  select: (el) => new ElementAdapter({
    disabled: el.disabled, multiple: el.multiple,
    options: [...el.options].map((o) => ({ value: o.value, selected: o.selected, disabled: o.disabled })),
  }, handle(el)),
};
```

The integration is responsible for:
- calling `updateField` when an element mounts or changes, and `removeElement` when it unmounts (including each option of a group);
- storing each new form in the framework's state;
- rendering each field from its control, spreading `control.attributes` onto the element.

---

## Roadmap

- **Formatting.** Showing a formatted value while a field isn't focused (for example `1,000`) is planned for a later version. It needs a rule that prevents a snapshot of the formatted text from being parsed back as the value.

---

## Project structure

```
src/
  validation/            # Pure validation logic, no DOM
    types.ts             # ValidationResultEnum, RuleConfig, MessageRule, ErrorState, ValidationsState
    ValidatorInput.ts
    ValidationStrategy.ts   # ValidationStrategy, BuiltInValidationStrategy, StrategiesFor
    ValidationsTemplate.ts
    sets/                # One file per validation set
  element/               # Framework-agnostic element contracts
    types.ts             # ElementKind and value families
    snapshots.ts         # Per-tag snapshots
    adapter.ts           # ElementAdapter, ElementHandle, FrameworkAdapters
  kind/                  # Kind → tag, control and validation set
    types.ts             # KindRulesMap, RulesFor, ControlValueFor, …
    registry.ts          # kindRegistry
  control/               # Single-field immutable state
    types.ts
    FormControl.ts
    kinds/               # One FormControl subclass per kind family
  form/                  # Form aggregate
    types.ts             # FieldConfig, CustomValidator, TypedFormConfig, …
    TypedForm.ts         # TypedForm, createTypedForm
```

---

## License

MIT
