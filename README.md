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
        ─▶ FormControl subclass for the kind ─▶ controlValue + context        (core)
        ─▶ ValidationsTemplate.validate(controlValue, context) + custom rules(data)
        ─▶ toPayload(data) ─▶ Payload[K]                                      (TypedForm.getPayload)
```

### Responsibilities

| Layer | Knows about | Responsible for |
|---|---|---|
| **Framework package** | its own elements | one reader per tag (`input`, `textarea`, `select`) that builds a snapshot and an `ElementHandle`; calling `updateField` / `removeElement`; rendering from the control's state and `attributes` |
| **`kinds`** (core, closed) | element kinds | the single list that gives each kind its tag, its `FormControl` subclass, and its rules and value types |
| **`FormControl`** (core) | one field's kind | building its typed value and validation context, field state (touched, focused, initial value) |
| **`ValidationsTemplate`** (core) | one value family | evaluating rules against the value type of its family (`string`, `number`, `boolean`…) |
| **`TypedForm`** (core) | `Payload` | creating controls, combining their state, running the subscriptions between fields, building the payload |

### Conventions

- **Immutability.** Every state change returns a new instance, or the same instance when nothing changed, so frameworks can detect changes by reference. A new form reuses every control that didn't change.
- **State changes vs commands.** State changes (`markFocused`, `setControlValue`…) return a new instance. Commands (`focusField`, `focusFirstInvalid`) act through the adapter's handle, never change state, and return whether something was focused.
- **No `any`.** Every field's rules, values and element type are checked by the compiler.

---

## Quick start

```ts
import { createTypedForm, ElementKind, ValidationResultEnum } from "@developing-out-of-curiosity-ts/object-form-model";
import { reactAdapters } from "some-react-integration"; // framework package

interface User {
  age: number;
  email: string;
  role?: string;
  password: string;
  confirmPassword: string;
}

const form = createTypedForm<User>()({
  adapters: reactAdapters,
  fields: {
    age: {
      kind: ElementKind.Number,
      toPayload: ({ controlValue }) => controlValue, // a number: typed by the kind
      rules: { required: { parameter: true }, min: { parameter: 18, message: "Adults only" } },
    },
    email: {
      kind: ElementKind.Email,
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true }, type: { message: "Invalid email" } },
    },
    role: {
      kind: ElementKind.Select,
      toPayload: ({ controlValue }) => controlValue || undefined,
    },
    password: {
      kind: ElementKind.Password,
      toPayload: ({ controlValue }) => controlValue,
      rules: { required: { parameter: true }, minLength: { parameter: 8 } },
    },
    confirmPassword: {
      kind: ElementKind.Password,
      toPayload: ({ controlValue }) => controlValue,
    },
  },
  subscriptions: {
    // confirmPassword reacts to the value of password
    confirmPassword: ({ on }) => {
      on("password", "controlValue", (password, confirmPassword) =>
        confirmPassword.setCustomRule({
          name: "matchesPassword",
          validate: ({ controlValue }) =>
            controlValue === password ? ValidationResultEnum.Valid : ValidationResultEnum.Invalid,
          message: "Passwords don't match",
        }));
    },
  },
});

// In an event handler
const next = form.updateField("age", inputElement); // a new form; `form` is unchanged
next.controls.age.validationState.result;           // ValidationResultEnum
next.getPayload();                                  // User | PayloadError
```

You give `createTypedForm` the payload type; the element types and each field's `kind` are inferred from the config. TypeScript can't infer some type arguments while others are given in the same call, hence the extra `()`. Each field's `kind` then narrows its `rules`, `controlValue`, `setControlValue` values and `updateField` element type.

To declare the fields separately, use `satisfies`. A type annotation (`const fields: FieldsConfig<User> = …`) compiles, but loses each field's kind:

```ts
const fields = { /* … */ } satisfies FieldsConfig<User>;
const form = createTypedForm<User>()({ adapters: reactAdapters, fields });
```

---

## Core concepts

### Element kinds

Each field declares its `kind` with the exported `ElementKind` enum (plain strings are not accepted). The set of kinds is closed.

| Kind | Tag read | Value family | Validation set |
|---|---|---|---|
| `Text`, `Search`, `Password`, `Hidden`, `Tel`, `Textarea` | input / textarea | value | `TextValidations` |
| `Email`, `Url`, `Color` | input | value | `EmailValidations`, `UrlValidations`, `ColorValidations` |
| `Number`, `Range` | input | value | `NumberValidations` |
| `Date`, `Time`, `DatetimeLocal`, `Month`, `Week` | input | value | `TimeValidations` |
| `Checkbox` (single) | input | checked | `BooleanValidations` |
| `File` | input | files | `FileValidations` |
| `Select` | select | options | `SingleOptionValidations` |
| `SelectMultiple` | select | options | `MultipleOptionValidations` |
| `RadioGroup` | input (one per option) | options | `SingleOptionValidations` |

If a snapshot's `type` (or a select's `multiple`) doesn't match the declared kind, `updateField` throws a `KindMismatchError`.

### Field config

```ts
interface FieldConfig<Payload, K, Kind> {
  kind: Kind;
  toPayload(data: ControlData<Kind>): Payload[K];    // required: converts the value to the DTO's type
  rules?: RulesFor<Kind>;                            // only the rules of this kind's validation set
  customRules?: CustomRule<Kind>[];                  // custom rules about this field
}
// With `array: true`, the field repeats its kind: see Array fields
```

`toPayload` is required because two fields of the same kind can map to different types (a `Date` input can become a `Date` or an ISO string). Each rule is `{ parameter, message? }`: the rule holds no value, the control passes its own. Built-in checks only take `{ message? }`.

### Values

**`controlValue` is the field's current value, which the control builds from its element according to the kind.** It isn't always the element's own `value`: a checkbox's `controlValue` is `true` or `false`, while its `value` in HTML is a text (`"on"` by default).

It's also what `setControlValue` / `setInitialControlValue` / `patchControlValue` take, and what `initialControlValue` holds:

| Kinds | Value |
|---|---|
| text, search, password, hidden, tel, email, url, textarea, color | `string` |
| date, time, datetime-local, month, week | `string`, in the input's own format (`"2026-05-04"`, `"08:30"`) |
| number, range | `number` (`NaN` when empty or unreadable) |
| checkbox | `boolean` |
| file | `readonly File[]` (a browser can't show these files in the input; the framework decides how to handle that) |
| select, group:radio | `string` |
| select:multiple | `readonly string[]` |
| any array field | `readonly { key, controlValue }[]` (see [Array fields](#array-fields)) |

**Custom rules and `toPayload` receive an object** (`control.data`) with `controlValue` and the element's own properties, with the browser's names:

| Kinds | Besides `controlValue` and `disabled` |
|---|---|
| text-like, textarea, color | `value` |
| number, range, and every date or time kind | `value` (the input's text), `badInput` |
| checkbox | `checked`, `value` (what a native form would send) |
| file | `files` |
| select, group:radio | `value`, `options: { value, selected, disabled }[]` |
| select:multiple | `options: { value, selected, disabled }[]` |
| any array field | `items`: the data of each item, with its `key` |

```ts
validate: ({ checked }) => (checked ? ValidationResultEnum.Valid : ValidationResultEnum.Invalid), // a checkbox
toPayload: ({ controlValue }) => new Date(controlValue),                                           // a date
```

**Both always agree.** When you change the `controlValue`, the element's property it comes from changes too. A checkbox's `value` isn't that property, so it stays the same:

```ts
control.data;                       // { controlValue: false, checked: false, value: "optionA", disabled: false }
control.setControlValue(true).data; // { controlValue: true,  checked: true,  value: "optionA", disabled: false }
```

- **Three ways to change values**, for example with data that arrives from the server:

  | Method | `controlValue` | `initialControlValue` |
  |---|---|---|
  | `setControlValue` | changes | stays |
  | `setInitialControlValue` | stays | changes |
  | `patchControlValue` | changes | changes |

  `patchControlValue` also replaces what the user typed. To keep it, call `setInitialControlValue` for the fields whose `hasChanged` is `true`.
- **`initialControlValue` is inferred.** It's whatever `patchControlValue` or `setInitialControlValue` last set. If neither was called, it's the value that a [subscription](#subscriptions) set when the form was created, or else the first snapshot taken from the element. If `setControlValue` is called before any element is read, the initial value stays empty, so it counts as a change.
- **`hasChanged`** compares the current value with `initialControlValue` (shallow comparison). Unreadable text in a number or time field (such as `1e`) always counts as a change, although its value looks empty.
- **`reset()`** restores `initialControlValue` and clears `isTouched`.
- **Selects.** A value that isn't in the options is kept, so data set before the element is read isn't lost, but the `type` rule reports it as `Invalid`. Once the element is read, its selection wins. A selected option that is disabled is still valid, and stays in the payload. In a multiple select the order of the values doesn't matter: the same values in another order aren't a change.

### Validation context

Each validation set is typed by the value it validates (`ValidationsTemplate<Rules, Value>`, `ValidationStrategy<Parameter, Value>`), so a rule only sees what its kind holds. The set receives the `controlValue` as it is (only a multiple select turns its list into a map, see [`MultipleOptionValidations`](#rules-by-set)), so a value that came from the DOM and one set with `setControlValue` validate the same way. What a rule needs besides the value travels in a context that the control builds from its snapshot:

```ts
interface ValidationContext {
  readonly disabled: boolean;               // a disabled field isn't validated
  readonly badInput?: boolean;              // number and time kinds: the user typed something unreadable ("1e"); counts as a value
  readonly available?: readonly ItemKey[];  // values of all the options, or keys of all the items, for the built-in `type` check
}
```

Each rule also receives every rule configured for the field, because some depend on another one: `step` counts from `min`, and `min` and `max` need each other to recognize an overnight range.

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

### Radio groups

A radio group is several `<input>`s that share a `name`, like the browser's `RadioNodeList`. The group control holds one adapter per option:

- Options are **matched by `value`**. An unknown value adds an option.
- Only one option stays checked: when an option arrives checked, the others become unchecked (the browser fires no event on the radio that gets unchecked).
- When an option unmounts, the framework calls **`removeElement(field, element)`**. If that option was checked, its value goes away with it. When the whole group is hidden, call `removeElement(field)` without an element: every option leaves and the value stays, like in the other kinds.
- Options are read one at a time, so an option that is **already checked when it is first read** sets `initialControlValue`: loading the page isn't a change. A value set with `patchControlValue` or `setInitialControlValue` takes priority.
- A value set before its option is read **waits for it**: reading the other options doesn't remove it. Until then the `type` rule reports it as `Invalid`, as in a select.
- `focusElement` goes to the checked option, or else to the first enabled one. It skips a checked option that is disabled, because the browser can't focus it.
- The group is disabled when every option is. A single disabled option can't be chosen by the user, but if it is already checked, its value stays valid.

### Array fields

A field with `array: true` repeats one kind: several emails, several files, or a list of checkboxes (there is no separate kind for a checkbox group). Every kind can be repeated except `RadioGroup`.

```ts
emails: {
  kind: ElementKind.Email,
  array: true,
  rules: { type: { message: "Invalid email" } },                              // each item
  arrayRules: { required: { parameter: true }, maxLength: { parameter: 5 } }, // the list
  toPayload: ({ items }) => items.map((item) => item.controlValue),
},
colors: {
  kind: ElementKind.Checkbox,
  array: true,
  arrayRules: { minLength: { parameter: 2, message: "Choose two or more" } },
  toPayload: ({ items }) => items.filter((item) => item.checked).map((item) => String(item.key)),
},
```

Its control is a `FormArrayControl`. It holds one `FormControl` per item, and its `controlValue` is a list of `{ key, controlValue }`. Each item's `controlValue` is the one a single field of that kind holds: `string` for an email, `boolean` for a checkbox, `readonly File[]` for a file.

- **Keys** are a `string` or a `number` that identifies the item for as long as it exists. A list of checkboxes uses each option's value; in other lists the app creates them. Don't use the item's position: it changes when another item is removed.
- **Two levels of rules.** Each item is validated by its kind's set, with `rules`. The list is validated by `MultipleOptionValidations`, with `arrayRules`. The control's `result` combines both, but its `errorsState` is only about the list: each item's errors are in its own control, in `items`.
- **The list rules count only the items that are not empty.** Two checked boxes out of five count as 2, and an email input that is still empty doesn't count. Disabled items do count, so disabling one never makes a valid list invalid.
- `addItem(field, key, value?)` and `removeItem(field, key)` change the list. `setControlValue` replaces the whole list, order included; items that keep their key keep their state.
- **Unmounting an element doesn't delete its item.** Only `removeItem`, `setControlValue`, `patchControlValue` and `reset` do.
- `updateField(field, element, key)` says which item the element belongs to. An unknown key adds the item, so a list of checkboxes fills itself as its elements mount. Those items are also part of `initialControlValue`, unless `patchControlValue` or `setInitialControlValue` was called; items added with `addItem` are a change.
- The array is disabled when it has items and all of them are disabled.
- `setRules` changes the rules of every item, `setArrayRules` the rules of the list, and `setCustomRule` the custom rules about the list.

An item has a single field. Items with several fields (an address with a street and a city) are out of scope for v1.

### `FormControl<Kind>`

The immutable state of one field. It doesn't know about `Payload`.

| Member | Description |
|---|---|
| `name`, `kind` | the payload key and the declared kind |
| `validators` | the kind's validation set, created with this field's rules (see [Validation context](#validation-context)) |
| `validationState` | `{ result, errorsState, customErrors }` |
| `controlValue`, `initialControlValue`, `hasChanged` | see [Values](#values) |
| `data` | what custom rules and `toPayload` receive: see [Values](#values) |
| `isTouched`, `isFocused`, `isDisabled` | interaction state, plus `disabled` from the snapshot |
| `attributes` | `{ name, type, multiple, required, minLength, … }` as plain data, for framework hooks to spread. Only the attributes that the element has in HTML: a textarea has no `pattern`, a color input has none of the text rules. The control still validates them |
| `update(adapter)` | takes a new snapshot |
| `removeElement(adapter?)` | the element unmounted: a radio group drops that option, or all of them without an adapter; the other kinds keep their value |
| `setControlValue(value)` / `setInitialControlValue(value)` / `patchControlValue(value)` / `reset()` | see [Values](#values) |
| `markFocused()` / `markBlurred()` / `markTouched()` | interaction state changes (`markBlurred` also touches the field) |
| `setRules(rules)` / `setCustomRule(rule)` | add or replace rules, usually from a [subscription](#subscriptions) |
| `focusElement(options?)` | command; returns `false` when there is no element to focus, or it is disabled |

### `TypedForm`

| Member | Description |
|---|---|
| `result` | `ValidationResultEnum` combining every field |
| `isTouched`, `hasChanged` | `true` when at least one field is |
| `controls` | one control per field, typed by its kind (a `FormArrayControl` for array fields) |
| `getPayload()` | the complete `Payload`, or a [`PayloadError`](#payload) with the reasons |
| `getPartialPayload()` | always an object; fields that are invalid, or that `toPayload` couldn't convert, are `undefined` |
| `updateField(field, element)` | reads the element with its tag's adapter and updates that control |
| `removeElement(field, element?)` | the framework unmounted an element |
| `addItem(field, key, value?)` / `removeItem(field, key)` | only for [array fields](#array-fields) |
| `markFocused(field)` / `markBlurred(field)` / `markTouched(field)` / `markAllTouched()` | interaction state changes |
| `setControlValue(values)` / `setInitialControlValue(values)` / `patchControlValue(values)` / `reset()` | values per field, typed by kind |
| `focusField(field)` | command; returns `false` when the field has no element |
| `focusFirstInvalid()` | command; returns `{ focused, skipped }` (see below) |

For an array field, `updateField`, `markFocused`, `markBlurred` and `markTouched` also take the item's `key` as their last argument, and `removeElement` takes the `key` instead of the element.

`focusFirstInvalid()` goes through the invalid fields in the order of `fields` and focuses the first one that has an element. The invalid fields it had to skip because they aren't rendered are in `skipped`. When `focused` is `undefined` and `skipped` isn't empty, the user can't see what is wrong, so the app has to show those fields:

```ts
const { focused, skipped } = form.focusFirstInvalid();
if (focused === undefined && skipped.length > 0) openSectionOf(skipped[0]);
```

A field counts as not rendered when the framework called `removeElement` or never gave it an element. The library can't tell when an element is mounted but hidden with CSS.

#### Payload

Validation only uses the fields' values. The payload is created when you ask for it: `getPayload()` checks every field, and calls `toPayload` for the valid and the disabled ones. If any field fails, it **returns** a `PayloadError` with all the reasons, so TypeScript makes you check it:

```ts
const payload = form.getPayload(); // User | PayloadError
if (payload instanceof PayloadError) {
  payload.reasons; // [{ field: "email", rule: "required", message: "Tell us your email" }]
} else {
  send(payload);
}
```

Each reason has the `field`, the `rule` that fails (or the custom rule's name) and its `message`. Reasons about one item of an array field also have its `key`.

A field can pass its rules and still have no value for the payload: an optional number that is empty is `NaN`, and a disabled field isn't validated. For those cases, throw a `ToPayloadError` in `toPayload`. It becomes one more reason, with `rule: "toPayload"`. Any other error is treated as a bug and isn't caught.

```ts
toPayload: ({ controlValue }) => {
  if (Number.isNaN(controlValue)) throw new ToPayloadError("age is empty");
  return controlValue;
},
```

Submitting is out of scope: the app or framework sends the payload however it wants.

---

## Validation

### Results

| `ValidationResultEnum` | Meaning |
|---|---|
| `Valid` | evaluated and passed |
| `Invalid` | evaluated and failed |
| `NotApplicable` | nothing to check: the field is disabled, it's empty and the rule isn't `required`, or no rules are configured |

Results combine with the precedence **`Invalid > Valid > NotApplicable`**, both when a control combines its rules and when the form combines its fields. `NotApplicable` counts as passing.

### Browser semantics

1. **Disabled** fields aren't validated (`NotApplicable`) and don't block the form. Unlike in a native form submission, they keep their value in the payload, so disabling every field while submitting loses nothing. That value hasn't been validated.
2. **`required` is always evaluated.**
3. **Empty optional fields pass.** When a field is empty, every rule except `required` is `NotApplicable`, built-in checks included.
4. **Unreadable input reports only `type`.** With `badInput` (the user typed `1e` in a number field), `required` passes, `type` fails, and every other rule is `NotApplicable`.
5. **No field is ever excluded.** A field that isn't rendered is still validated against its stored value. For fields that are only sometimes required, use a [subscription](#subscriptions).

A field is **empty** when:

| Family | Empty when |
|---|---|
| text-like and color | the value is `""` |
| number | the value is `NaN` and there is no `badInput` |
| time | the value is `""` and there is no `badInput` |
| checked | the value is `false` |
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
| `minLength` / `maxLength` | the value's length is within the bound |
| `pattern` | the whole value matches |

#### `EmailValidations`, `UrlValidations`, `ColorValidations`

The text rules plus the built-in `type` check. `type` always runs; a configured `pattern` is checked in addition to it. The browser ignores `pattern` on a color input, but this library checks it.

#### `NumberValidations` — number, range

Range validates exactly like number. It doesn't correct values the way the browser's slider does.

| Rule | Valid when… |
|---|---|
| `required` | not empty |
| `min` / `max` (`number`) | the value is within the bound |
| `step` (`number`) | `(value - base) / step` is within `1e-9` of a whole number; `base = min ?? 0`. Checked only when configured. |
| `type` (built in) | `!badInput` |

#### `TimeValidations` — date, time, datetime-local, month, week

Limits are written as strings in the input's own HTML format (`"2024-01-31"`, `"08:30"`, `"2024-01-31T08:30"`, `"2024-01"`, `"2024-W05"`). `step` is in the kind's unit: days for date, seconds for time and datetime-local, months for month, weeks for week. The set receives the value and the limits as strings in that format, and a single set covers every time kind.

| Rule | Valid when… |
|---|---|
| `required` | not empty |
| `min` / `max` | the value is within the bound. For `time`, `min > max` is an overnight range: valid when `value >= min` **or** `value <= max`. A value outside it fails both rules, as in the browser. |
| `step` | aligned to the step from `min`. Without `min`, it counts from the browser's default: `1970-01-01`, `00:00`, `1970-01` or `1970-W01`. Checked only when configured. |
| `type` (built in) | `!badInput` |

#### `BooleanValidations` — single checkbox

| Rule | Valid when… |
|---|---|
| `required` | the value is `true` |

#### `FileValidations`

| Rule | Valid when… |
|---|---|
| `required` | not empty |
| `accept` | every file's MIME type or extension matches (same syntax as the HTML attribute; the browser only uses it to filter the file picker) |
| `pattern` | every file name matches |

#### `SingleOptionValidations` — select, group:radio

| Rule | Valid when… |
|---|---|
| `required` | something is selected (a selected placeholder option with `value=""` counts as nothing) |
| `type` (built in) | every selected value is in `available` |

#### `MultipleOptionValidations` — select:multiple, and the list of an array field

It validates a `ReadonlyMap<ItemKey, unknown>`, so no key is repeated: the selected options, or the items that are not empty. The rules only look at the keys. The values are there for future rules; each item's own control validates its value.

| Rule | Valid when… |
|---|---|
| `required` | something is selected |
| `minLength` / `maxLength` | the number of selected items is within the bound |
| `type` (built in) | every selected value is in `available` |

### Custom rules

```ts
interface CustomRule<Kind> {
  name: string;                                  // key in the control's customErrors
  validate(data: ControlData<Kind>): ValidationResultEnum;
  message?: string;
}
```

- They return the enum, so a rule can say "doesn't apply right now" (`NotApplicable`).
- They only receive the field's own [data](#values): its `controlValue` (an empty number is `NaN`, an empty text is `""`) and its element's properties. A rule that depends on another field is set by a [subscription](#subscriptions).
- They **run even when the field is empty**. They're `NotApplicable` when the field is disabled.
- Their results go into `customErrors`, with `type: "customError"` (the browser's `ValidityState` key for custom checks).

Async custom rules and form-level rules are out of scope for v1. A form-level rule can be written as a field's custom rule.

---

## Subscriptions

A field can react to the others: change its rules, its value or anything else its control can change. `on` takes the other field, what to watch, and a function that receives it with this field's own control and **returns the next control**:

```ts
createTypedForm<Order>()({ // interface Order { age: number; license: string; total: number; shipping: number }
  adapters: reactAdapters,
  fields,
  subscriptions: {
    license: ({ on }) => {
      // Only adults need a license
      on("age", (age) => age.controlValue >= 18, (isAdult, license) =>
        license.setRules({ required: { parameter: isAdult } }));
    },
    shipping: ({ on }) => {
      on("total", "controlValue", (total, shipping) => shipping.setControlValue(total > 100 ? 0 : 10));
    },
  },
});
```

**What to watch** is one of these:

- The name of any public property of the control, such as `"controlValue"`, `"isTouched"`, `"isDisabled"` or `"validationState"`.
- A function, for something inside a property or a combination: `(email) => email.validationState.result`.

**When it runs:**

- Once when the form is created, so a rule set by a subscription exists from the start. A value set at that moment is also the field's `initialControlValue`, so the new form hasn't changed. After that, `setControlValue` counts as a change, as usual.
- After that, every time what it watches changes. Contents are compared, not references, so reading `validationState` again isn't a change.
- Before the new form is returned. You never see a form with half of its reactions.
- A reaction can trigger others. If they never settle, the form throws a `SubscriptionLoopError` with the fields involved.

**Rules to follow:**

- Return the control you receive when there is nothing to change.
- Don't change anything else inside the function. Forms are immutable, and the function runs again for every new form.
- A subscription can't disable its field: `isDisabled` is read from the element, so the app disables it when it renders.

There's nothing to unsubscribe: subscriptions are part of the config, and every copy of the form shares them.

---

## Errors

The library throws only for mistakes in the app or in the framework integration. What the user types never throws: it's reported in `validationState`, and `getPayload()` returns it in a `PayloadError`. Every error extends `FormModelError` and has a `code` from the `FormModelErrorCode` enum, so you can catch one error by its class or all of them by the base class.

| Error | Thrown when | Data |
|---|---|---|
| `DuplicateKeyError` | an item is added to an array field with a key that another item already has | `field`, `key` |
| `InvalidAcceptError` | an item of an `accept` rule isn't a MIME type, a group such as `image/*`, or an extension with its dot | `accept` |
| `InvalidLimitError` | the `min` or `max` of a time field isn't a real date or time, or is written for another kind (`"08:30"` in a date field) | `limit`, `kind` (only when it's for another kind) |
| `InvalidPatternError` | a `pattern` rule isn't a valid regular expression | `pattern` |
| `InvalidStepError` | a `step` rule isn't a finite number greater than 0 | `step` |
| `KindMismatchError` | the element isn't of the kind its field declares | `field`, `kind`, `received` |
| `PayloadError` | never thrown: `getPayload()` returns it when the payload can't be created | `reasons` |
| `SubscriptionLoopError` | some subscriptions trigger each other without end | `fields` |
| `ToPayloadError` | your `toPayload` throws it when it can't convert a value | the message |

```ts
try {
  form.updateField("email", element);
} catch (error) {
  if (error instanceof KindMismatchError) console.error(error.field, error.received);
  else if (error instanceof FormModelError) report(error.code);
  else throw error;
}
```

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
- calling `updateField` when an element mounts or changes, and `removeElement` when it unmounts (including each option of a radio group, and each item of an array field);
- storing each new form in the framework's state;
- rendering each field from its control, spreading `control.attributes` onto the element.

---

## Roadmap

- **Formatting.** Showing a formatted value while a field isn't focused (for example `1,000`) is planned for a later version. It needs a rule that prevents a snapshot of the formatted text from being parsed back as the value.

---

## Project structure

```
src/
  equality.ts            # Comparing values by content
  errors.ts              # FormModelError, its subclasses and FormModelErrorCode
  validation/            # Pure validation logic, no DOM
    types.ts             # ValidationResultEnum, RuleConfig, MessageRule, ValidationContext, ErrorState, …
    ValidationStrategy.ts   # ValidationStrategy, BuiltInValidationStrategy, StrategiesFor
    ValidationsTemplate.ts
    sets/                # One file per validation set
  element/               # Framework-agnostic element contracts
    types.ts             # ElementKind and value families
    snapshots.ts         # Per-tag snapshots
    adapter.ts           # ElementAdapter, ElementHandle, FrameworkAdapters
  kind/                  # Kind → tag, control and validation set
    types.ts             # RulesFor, ControlValueFor, TagFor, … derived from kinds
    createControl.ts     # The empty control of any kind
    registry.ts          # kinds: the single list of kinds, checked by kindRegistry
  control/               # Single-field immutable state
    types.ts
    FormControl.ts
    FormArrayControl.ts  # A list of items, one FormControl each
    kinds/               # One FormControl subclass per kind family
  form/                  # Form aggregate
    types.ts             # FieldConfig, CustomRule, TypedFormConfig, …
    state.ts             # The controls of a form and its subscriptions
    reasons.ts           # Why a field has no payload
    TypedForm.ts         # TypedForm, createTypedForm
```

---

## License

MIT
