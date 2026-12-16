# @developing-out-of-curiosity-ts/object-form-model

> Framework-agnostic TypeScript library for form state, validation, and payload construction.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## Overview

`object-form-model` decouples form logic from the UI layer by keeping state, validation rules, value transformations, and payload construction inside a pure TypeScript domain layer. Any framework adapter (React, Vue, Svelte, plain DOM) can subscribe to the form and render it; the core never knows which one is running.

The library models forms the same way a browser does: validation rules are properties of the element, not of the payload. Each field has a _validation set_ — a class determined by its element kind — and that set evaluates a standardized `ValidatorInput` contract rather than raw DOM nodes. This keeps the core unit-testable without a browser.

> **Not a security layer.** Client-side validation can always be bypassed. Definitive validation and authorization belong on the server. This library solves user experience, state predictability, and end-to-end type safety.

---

## Installation

```bash
npm install @developing-out-of-curiosity-ts/object-form-model
```

---

## Architecture

Three layers compose the full pipeline:

```
DOM Element → ElementAdapter (toValidatorInput) → FormControl (snapshot) → ValidationsTemplate.validate → TypedForm (.payload)
```

1. **Input extraction (element adapter + `FormControl`)** — the framework adapter reads the DOM element once via `toValidatorInput()`, producing a frozen `ValidatorInput` snapshot. The control derives all of its state from that snapshot and keeps the adapter only as a handle for imperative actions such as `focus()`.
2. **Validation (`ValidationsTemplate`)** — holds only static rule configuration; `validate(input)` evaluates a `ValidatorInput` with full type safety, without branching on element kinds.
3. **Payload construction (`TypedForm`)** — aggregates every field's `payloadValue` into a fully typed `Payload` DTO when the form is valid, or into `partialPayload` (with `undefined` for invalid fields) at any time.

### State update flow

`TypedForm` is configured with a `controlConstructors` registry — a map of `ElementKind → FormControl subclass` — so it knows which class to instantiate for each field. When the framework detects a change it calls `form.updateField(field, element)`, which runs `updateControl(element)` on only the matching control and returns a new `TypedForm` with that one control replaced.

```
framework event → form.updateField(field, element) → control.updateControl(element) → new TypedForm
```

---

## Core Concepts

### `ValidatorInput`

The unified contract between DOM elements and validators. The element adapter builds this object so validators never touch the DOM directly.

```ts
interface OptionsValue {
  selected:  string[]; // chosen values
  available: string[]; // all valid options
}

interface ValidatorInput {
  valueAsText:   string;
  valueAsNumber: number;
  valueAsDate:   Date | null;
  checked:       boolean;
  files:         File[];
  valueAsArray:  OptionsValue;
}
```

> **`valueAsArray` for option sets:** for `<select multiple>` and grouped checkboxes, `selected` holds the checked values. For `<select>` (single) and radio groups, the adapter populates `available` with every available option so the Type rule can validate without extra config.

> **`datetime-local` normalization:** `valueAsDate` is computed as `element.valueAsDate ?? (Number.isNaN(element.valueAsNumber) ? null : new Date(element.valueAsNumber))`.

---

### `ValidationStrategy`

A single validation rule. Each concrete strategy receives a typed `validationParameter` and an optional `errorMessage`, implements `isValid(input)` against `ValidatorInput`, and belongs to one of four outcome states:

| `ValidationResultEnum` | Meaning |
|---|---|
| `Valid` | Rule evaluated and passed |
| `Invalid` | Rule evaluated and failed |
| `NotApplicable` | Rule does not logically apply to this data type |
| `Undefined` | Rule was not configured |

```ts
abstract class ValidationStrategy<ValidationParameter> {
  abstract readonly errorType: ValidationType; // matches browser's ValidityState key
  abstract isValid(input: ValidatorInput): boolean;
  getErrorMessage(): string | undefined;
  getValidationParameter(): ValidationParameter;
}
```

---

### `ValidationsTemplate`

A set of `ValidationStrategy` constructors for one kind of form element. It owns the mapping from `HTMLValidationAttributes` keys to strategy classes. Its configuration holds only the rules, never a value: the value is passed to `validate(input)`, which returns a `ValidationsState`.

```ts
const validations = new TextValidations({
  rules: {
    required:  { validationParameter: true,  errorMessage: "This field is required." },
    minLength: { validationParameter: 5,     errorMessage: "At least 5 characters." },
  },
});

validations.validate({ valueAsText: "hi", ... }).isValid; // ValidationResultEnum.Invalid — too short
```

---

### `FormControl`

Immutable state of one field, generic on `Payload`, the key `K`, and the element type `Element`. Each operation returns a **new** control when something changes and the **same** control when nothing does, so frameworks can detect changes by reference.

All state is derived from a frozen snapshot (`input`). The control also holds an `elementAdapter`, but only as a handle for imperative actions (`focus`, `blur`); it is never read to compute state, so an old copy of a control never changes when the live element does.

| Property / Method | Description |
|---|---|
| `input` | `ValidatorInput` snapshot taken at the last update; what validation runs against |
| `elementAdapter` | Handle to the bound element for imperative actions; `undefined` until bound |
| `payloadValue` | Current value; `undefined` while the field is not valid |
| `defaultValue` | The field's default value |
| `validationState` | Result of running all configured rules |
| `isTouched` | `true` after `blur()` or `click()` |
| `isFocused` | `true` after `focus()`, `false` after `blur()` |
| `hasChanged` | `true` when current value differs from default |
| `updateControl(element)` | Snapshots the element through its adapter and returns a new control |
| `patchValue(value)` | New default; also updates current value if unchanged |
| `setValue(value)` | New current value only; never changes the default |
| `reset()` | Restores default value, clears touched state |

---

### `TypedForm`

Aggregates all `FormControl` instances and derives form-level state. Immutable and framework-agnostic — no framework state, no events.

```ts
const form = new TypedForm<{ username: string; age: number }>({
  controlConstructors: reactControlConstructors, // provided by adapter package
  fieldsConfig: {
    username: {
      elementToPayloadAdapter: (el) => (el as HTMLInputElement).value || undefined,
      validationsConfig: {
        rules: { required: { validationParameter: true } },
      },
    },
    age: {
      elementToPayloadAdapter: (el) => {
        const n = (el as HTMLInputElement).valueAsNumber;
        return Number.isNaN(n) ? NaN : n;
      },
    },
  },
});
```

| Property / Method | Description |
|---|---|
| `isValid` | `true` when no field is invalid (unmounted fields do not block it) |
| `isTouched` | `true` once at least one field has been blurred or clicked |
| `hasChanged` | `true` when at least one field's value differs from its default |
| `fields` | State of each field, keyed by `Payload` key |
| `payload` | Complete `Payload`; `undefined` while the form is not valid |
| `partialPayload` | All field values; invalid fields present as `undefined` |
| `updateField(field, element)` | Updates only the matching control from the element |
| `focus(field)` | Marks field as focused |
| `blur(field)` | Marks field as touched and not focused |
| `click(field)` | Marks field as touched |
| `patchValue(values)` | New default values; updates current values of unchanged fields |
| `setValue(values)` | New current values; does not change defaults |
| `reset()` | Every field returns to its default value, untouched |

---

### Element Adapters

The library provides abstract factory base classes for each element kind. A framework integration subclasses the appropriate factory and maps the framework's element to `ChildrenFormElementI`. The core never imports framework APIs.

| Factory | Use for |
|---|---|
| `InputElementAdapterFactory<E>` | `<input>` of any type |
| `SelectElementAdapterFactory<E>` | `<select>` (single and multiple) |
| `TextareaElementAdapterFactory<E>` | `<textarea>` |

---

## Validation Sets

Different element kinds share a validation set when all their rules expect the same input type and work correctly regardless of element-specific attributes.

| Validation Set | Element | Type / Notes |
|---|---|---|
| `TextValidations` | `<textarea>`, `<input>` | `text`, `search`, `hidden`, `password` |
| `SpecificPatternValidations` | `<input>` | `email`, `tel`, `url` — extends `TextValidations` |
| `NumberValidations` | `<input>` | `number`, `range` |
| `TimeValidations` | `<input>` | `date`, `datetime-local`, `time`, `month`, `week` |
| `BooleanValidations` | `<input>` | `checkbox` (standalone boolean toggle) |
| `FileValidations` | `<input>` | `file` |
| `ColorValidations` | `<input>` | `color` |
| `SingleOptionValidations` | `<select>` (single), `<input>` | `radio` |
| `MultipleOptionValidations` | `<select multiple>`, `<input>` | `checkbox` (grouped) |

---

## Validation Rules by Set

Each cell states the rule for `isValid`. **— n/a** means the rule does not logically apply and is treated as `NotApplicable`.

### `TextValidations` — `valueAsText`

| Rule | Valid when… |
|---|---|
| `required` | `valueAsText.length > 0` |
| `min` / `max` | — n/a |
| `minLength` | `valueAsText.length >= minLength` |
| `maxLength` | `valueAsText.length <= maxLength` |
| `step` | — n/a |
| `type` | `typeof valueAsText === "string"` |
| `pattern` | `valueAsText` matches the configured regex |

### `SpecificPatternValidations` — `valueAsText` (email, tel, url)

| Rule | Valid when… |
|---|---|
| `required`, `minLength`, `maxLength` | _inherited from `TextValidations`_ |
| `type` | `valueAsText` matches the built-in format for the subtype (RFC 5322 for email, E.164 for tel, valid URL for url) |
| `pattern` | — n/a |

### `NumberValidations` — `valueAsText`, `valueAsNumber`

| Rule | Valid when… |
|---|---|
| `required` | `valueAsText.trim().length > 0` and `!Number.isNaN(valueAsNumber)` |
| `min` | `!Number.isNaN(valueAsNumber)` and `valueAsNumber >= min` |
| `max` | `!Number.isNaN(valueAsNumber)` and `valueAsNumber <= max` |
| `minLength` / `maxLength` | — n/a |
| `step` | `(valueAsNumber - base) % step === 0` |
| `type` | `valueAsText === ""` or `Number.isFinite(valueAsNumber)` |
| `pattern` | `valueAsText` matches the configured regex |

### `TimeValidations` — `valueAsText`, `valueAsDate`

| Rule | Valid when… |
|---|---|
| `required` | `valueAsText !== ""` and `valueAsDate instanceof Date && !Number.isNaN(valueAsDate.getTime())` |
| `min` | `valueAsDate !== null` and `valueAsDate.getTime() >= minDate.getTime()` |
| `max` | `valueAsDate !== null` and `valueAsDate.getTime() <= maxDate.getTime()` |
| `minLength` / `maxLength` | — n/a |
| `step` | Elapsed time from reference `Date` aligns with the configured step interval |
| `type` | `valueAsText === ""` or `(valueAsDate instanceof Date && !Number.isNaN(valueAsDate.getTime()))` |
| `pattern` | — n/a |

### `BooleanValidations` — `checked`

| Rule | Valid when… |
|---|---|
| `required` | `checked === true` |
| `min` / `max` / `minLength` / `maxLength` / `step` | — n/a |
| `type` | `typeof checked === "boolean"` |
| `pattern` | — n/a |

### `FileValidations` — `files`

| Rule | Valid when… |
|---|---|
| `required` | `files.length > 0` and each `File` has a non-empty `name` |
| `min` / `max` / `minLength` / `maxLength` / `step` | — n/a |
| `type` | Every file's MIME type or extension matches the configured `accept` rule |
| `pattern` | Every `file.name` matches the configured regex |

### `ColorValidations` — `valueAsText`

| Rule | Valid when… |
|---|---|
| `required` | `valueAsText.length > 0` |
| `min` / `max` / `minLength` / `maxLength` / `step` | — n/a |
| `type` | `valueAsText` matches a valid CSS hex color (`#rrggbb`) |
| `pattern` | `valueAsText` matches the configured regex |

### `SingleOptionValidations` — `valueAsArray`

| Rule | Valid when… |
|---|---|
| `required` | `valueAsArray.selected.length > 0` |
| `min` / `max` / `minLength` / `maxLength` / `step` | — n/a |
| `type` | `valueAsArray.selected.every(v => valueAsArray.available.includes(v))` |
| `pattern` | — n/a |

### `MultipleOptionValidations` — `valueAsArray`

`minLength` and `maxLength` apply to the count of selected items.

| Rule | Valid when… |
|---|---|
| `required` | `valueAsArray.selected.length > 0` |
| `min` / `max` | — n/a |
| `minLength` | `valueAsArray.selected.length >= minLength` |
| `maxLength` | `valueAsArray.selected.length <= maxLength` |
| `step` | — n/a |
| `type` | `valueAsArray.selected.every(v => valueAsArray.available.includes(v))` |
| `pattern` | — n/a |

---

## Extending the Library

### Writing a framework adapter

Subclass the appropriate adapter factory and implement the abstract properties by reading from the framework element:

```ts
import { TextareaElementAdapterFactory } from "@developing-out-of-curiosity-ts/object-form-model";

class VueTextareaAdapter extends TextareaElementAdapterFactory<HTMLTextAreaElement> {
  get name()      { return this.element?.name; }
  get value()     { return this.element?.value; }
  get disabled()  { return this.element?.disabled; }
  get required()  { return this.element?.required; }
  get minLength() { return this.element?.minLength; }
  get maxLength() { return this.element?.maxLength; }
  focus = (opts?: FocusOptions) => this.element?.focus(opts);
  blur  = () => this.element?.blur();
  // toValidatorInput() is inherited: it builds the snapshot from the getters above.
}
```

### Writing a custom `ValidationStrategy`

```ts
import { ValidationStrategy } from "@developing-out-of-curiosity-ts/object-form-model";

class DigitsOnlyStrategy extends ValidationStrategy<boolean> {
  readonly errorType = "patternMismatch" as const;
  isValid({ valueAsText }: ValidatorInput): boolean {
    return /^\d+$/.test(valueAsText);
  }
}
```

### Writing a custom `ValidationsTemplate`

```ts
import { ValidationsTemplate } from "@developing-out-of-curiosity-ts/object-form-model";
import { TextRequired, TextMinLength } from "@developing-out-of-curiosity-ts/object-form-model";

class PhoneValidations extends ValidationsTemplate {
  protected readonly strategies = {
    required:  TextRequired,
    minLength: TextMinLength,
    // pattern handled by DigitsOnlyStrategy registered separately
  };
}
```

---

## Project Structure

```
src/
  validation/          # Pure validation logic — no DOM coupling
    types.ts           # ValidationResultEnum, HTMLValidationAttributes, ErrorState, ValidationsState
    ValidatorInput.ts  # ValidatorInput interface
    ValidationStrategy.ts
    ValidationsTemplate.ts
    sets/              # One file per element kind
  element/             # Framework-agnostic element contracts
    types.ts           # ElementKind
    interfaces.ts      # ChildrenFormElementI hierarchy
    adapters.ts        # Abstract factory base classes
  control/             # Single-field immutable state
    types.ts           # FormControlConfig, formControlI
    FormControl.ts
  form/                # Form aggregate
    types.ts           # TypedFormConfig, TypedFormI, ControlConstructors
    TypedForm.ts
```

---

## License

MIT
