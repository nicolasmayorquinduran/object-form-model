/**
 * ============================================================================================
 *  USAGE WALKTHROUGH: the whole flow, from the app developer's point of view
 * ============================================================================================
 *
 * A conference registration form that uses all 22 element kinds and exercises the edge cases
 * of the design. Read it top to bottom:
 *
 *   PART A: the DTO and the form definition                 (what an app developer writes)
 *   PART B: a plain-DOM integration                          (what a framework package writes)
 *   PART C: rendering a field from its control               (what a framework hook does)
 *   PART D: scenarios, one per edge case, with the expected state as comments
 *   PART E: compile-time guarantees (mistakes that don't compile)
 *
 * The library methods are still stubs, so NOTHING HERE RUNS. The file is only type-checked
 * against the real types (it lives outside `src/`, so it's not part of the build):
 *
 *   npx tsc --noEmit --strict --target ES2020 --module ESNext --moduleResolution bundler \
 *     --lib ES2020,DOM --skipLibCheck docs/usage-walkthrough.ts
 *
 * Conventions in the comments:
 *   // → ...           expected state after the line (each one could become a test case)
 *   // ⚠ DX:          friction I noticed while writing this as a library user. Worth your opinion.
 *   // @ts-expect-error   the next line must NOT compile (if it ever did, this file would fail)
 *
 * Add your comments anywhere. I'd suggest prefixing them with `// 💬` so they're easy to find.
 *
 * --------------------------------------------------------------------------------------------
 *  REAL PROBLEMS THE COMPILER FOUND WHILE WRITING THIS
 * --------------------------------------------------------------------------------------------
 *
 *  ✅ 1. FIXED. Controls of optional DTO fields were typed `| undefined`, because `ControlsOf`
 *        copied the `?` from the DTO. Every field always has a control.
 *
 *  🐞 2. A helper can't take "any control": `FormControl<ElementKind.Number>` is NOT assignable to
 *        `FormControl<ElementKind>` (the protected `init` makes the type invariant in `Kind`).
 *        Workaround below: make the helper generic, `<K extends ElementKind>(c: FormControl<K>)`.
 *        That works, but integrations will try `FormControl<ElementKind>` first and get a
 *        confusing error. Options: export an `AnyFormControl` type, or a read-only view interface.
 *
 *  🐞 3. The project's tsconfig has `lib: ["ES2020", "DOM"]` without "DOM.Iterable", so
 *        `[...el.files]` and `[...el.options]` don't compile, and the README's integration
 *        example uses exactly that. Workaround below: `Array.from(...)`. Fix: add "DOM.Iterable"
 *        or change the README example.
 */

import {
  createTypedForm,
  ElementAdapter,
  ElementKind,
  ValidationResultEnum,
  type ElementFor,
  type ElementHandle,
  type ErrorState,
  type FormControl,
  type FrameworkAdapters,
  type TypedForm,
} from "../src/index";

// ============================================================================================
// PART A: the DTO and the form definition
// ============================================================================================

type TicketType = "standard" | "vip" | "student";

/** What the backend expects. This type is the contract: every field below must produce it. */
interface Registration {
  // value family: text-like
  fullName: string; //            input:text
  email: string; //               input:email
  website?: string; //            input:url        optional: an empty value must pass
  phone?: string; //              input:tel        optional, format given with `pattern`
  password: string; //            input:password
  confirmPassword: string; //     input:password   cross-field: must equal `password`
  referralCode?: string; //       input:hidden     filled from the URL, never typed by the user
  university?: string; //         input:search
  bio?: string; //                textarea

  // value family: numbers
  age: number; //                 input:number     badInput ("1e") is an edge case
  experienceLevel: number; //     input:range      a range is never empty in the browser

  // value family: time
  arrivalDate: Date; //           input:date       payload is a Date, not the "2026-05-04" string
  departureDate: Date; //         input:date       cross-field: after `arrivalDate`
  checkInTime: string; //         input:time       overnight window 20:00 → 02:00 (min > max)
  talkSlot?: Date; //             input:datetime-local, 15-minute steps
  memberSince?: string; //        input:month
  preferredWeek?: string; //      input:week

  // value family: color
  badgeColor: string; //          input:color

  // checked family
  acceptsTerms: boolean; //       input:checkbox   required = must be checked
  isCompany: boolean; //          input:checkbox   drives `companyName` and `vatNumber`

  // conditional fields
  companyName?: string; //        input:text       required only when isCompany (custom rule)
  vatNumber?: string; //          input:text       DISABLED when not isCompany (canDisable)

  // files family
  cv?: File; //                   input:file       accept PDF only
  studentProof?: File; //         input:file       required only when ticketType is "student"

  // options family
  ticketType: TicketType; //      group:radio      several <input type="radio" name="ticketType">
  workshops: string[]; //         group:checkbox   1 to 3; the VIP-only option unmounts sometimes
  country: string; //             select           placeholder option with value ""
  languages: string[]; //         select:multiple
}

/** Plain DOM: the element type for each tag. A React package would give its own element types. */
interface DomElements {
  input: HTMLInputElement;
  textarea: HTMLTextAreaElement;
  select: HTMLSelectElement;
}

// Small helpers an app would write for `toPayload` and custom rules.
const result = (ok: boolean) =>
  ok ? ValidationResultEnum.Valid : ValidationResultEnum.Invalid;
const optionalText = (value: string) => value || undefined;
const isTicketType = (v: string | undefined): v is TicketType =>
  v === "standard" || v === "vip" || v === "student";

// `toPayload` and custom rules receive the control's value, typed by the field's `kind`:
//   a string for text and time kinds, a number for number/range, a boolean for a checkbox,
//   `readonly File[]` for a file input, a string for select/radio, `readonly string[]` for
//   select:multiple and checkbox groups.
// ⚠ DX: `toPayload` must return `Payload[K]` for ANY value, even an invalid or empty one,
//   because custom rules of other fields receive this value even when the field is invalid
//   (agreed design). For `arrivalDate: Date`, an empty field gives `new Date("")`, an
//   "Invalid Date". For `ticketType` I have to pick a fallback. Alternatives to discuss:
//   `toPayload` returns `Payload[K] | undefined` and the form only calls it for valid fields,
//   or custom rules receive `undefined` for invalid fields.

/**
 * Defined once by the app, for example at module level. The app gives the DTO; the element types
 * come from `adapters`, and each field keeps its `kind`, which types its `toPayload`, `rules`,
 * `customRules`, value and element.
 */
export const registrationForm = createTypedForm<Registration>()({
  adapters: domAdapters(), // from the framework package (PART B)
  fields: {
    // -------------------------------------------------------------- text-like
    fullName: {
      kind: ElementKind.Text,
      toPayload: (value) => value.trim(),
      rules: {
        required: { parameter: true, message: "Tell us your name" },
        minLength: { parameter: 2 },
        maxLength: { parameter: 80 },
      },
    },
    email: {
      kind: ElementKind.Email,
      toPayload: (value) => value.toLowerCase(),
      rules: {
        required: { parameter: true },
        type: { message: "That doesn't look like an email" }, // built-in check: only the message is set
      },
    },
    website: {
      kind: ElementKind.Url,
      toPayload: optionalText, // "" → undefined, which `website?: string` accepts
      // no `required`: an empty value is NotApplicable, and the built-in url check is skipped
    },
    phone: {
      kind: ElementKind.Tel,
      toPayload: optionalText,
      rules: {
        pattern: {
          parameter: "\\+?[0-9 ]{7,15}",
          message: "Digits and spaces only",
        },
      },
    },
    password: {
      kind: ElementKind.Password,
      toPayload: (value) => value,
      rules: {
        required: { parameter: true },
        minLength: { parameter: 8, message: "At least 8 characters" },
        pattern: { parameter: "(?=.*[0-9]).*", message: "Include a number" },
      },
    },
    confirmPassword: {
      kind: ElementKind.Password,
      toPayload: (value) => value,
      rules: { required: { parameter: true } },
      customRules: [
        {
          name: "matchesPassword",
          validate: (value, { password }) => result(value === password),
          message: "Passwords don't match",
        },
      ],
    },
    referralCode: {
      kind: ElementKind.Hidden,
      toPayload: optionalText,
      rules: { pattern: { parameter: "[A-Z]{3}-[0-9]{4}" } },
    },
    university: {
      kind: ElementKind.Search,
      toPayload: optionalText,
    },
    bio: {
      kind: ElementKind.Textarea,
      toPayload: optionalText,
      rules: { maxLength: { parameter: 500, message: "500 characters max" } },
    },

    // -------------------------------------------------------------- numbers
    age: {
      kind: ElementKind.Number,
      toPayload: (value) => value, // NaN when empty or unreadable
      rules: {
        required: { parameter: true },
        min: { parameter: 18, message: "Adults only" },
        max: { parameter: 120 },
        step: { parameter: 1, message: "Whole years" },
        type: { message: "Not a number" }, // shown when the user types "1e" (badInput)
      },
    },
    experienceLevel: {
      kind: ElementKind.Range,
      toPayload: (value) => value,
      rules: { min: { parameter: 1 }, max: { parameter: 5 } },
    },

    // -------------------------------------------------------------- time
    arrivalDate: {
      kind: ElementKind.Date,
      toPayload: (value) => new Date(value), // "2026-05-02" → UTC midnight; "" → Invalid Date (⚠ DX above)
      rules: {
        required: { parameter: true },
        min: {
          parameter: "2026-05-01",
          message: "The conference starts on May 1st",
        }, // the input's own format
        max: { parameter: "2026-05-10" },
      },
    },
    departureDate: {
      kind: ElementKind.Date,
      toPayload: (value) => new Date(value),
      rules: {
        required: { parameter: true },
        max: { parameter: "2026-05-15" },
      },
      customRules: [
        {
          name: "afterArrival",
          validate: (value, { arrivalDate }) => {
            // can't compare until both have a real date: say "doesn't apply" instead of failing
            if (!value || Number.isNaN(arrivalDate.getTime())) {
              return ValidationResultEnum.NotApplicable;
            }
            return result(new Date(value) > arrivalDate);
          },
          message: "Departure must be after arrival",
        },
      ],
    },
    checkInTime: {
      kind: ElementKind.Time,
      toPayload: (value) => value, // keep "21:30" as a string: toPayload decides the DTO type
      rules: {
        required: { parameter: true },
        // min > max = overnight range: valid from 20:00 to midnight OR from midnight to 02:00
        min: { parameter: "20:00" },
        max: {
          parameter: "02:00",
          message: "Front desk is open 20:00 to 02:00",
        },
      },
    },
    talkSlot: {
      kind: ElementKind.DatetimeLocal,
      toPayload: (value) => (value ? new Date(value) : undefined),
      rules: {
        min: { parameter: "2026-05-01T09:00" },
        step: { parameter: 900, message: "Slots start every 15 minutes" }, // seconds, as in HTML
      },
    },
    memberSince: {
      kind: ElementKind.Month,
      toPayload: optionalText, // "2019-03"
      rules: { max: { parameter: "2026-04" } },
    },
    preferredWeek: {
      kind: ElementKind.Week,
      toPayload: optionalText, // "2026-W18"
      rules: { min: { parameter: "2026-W18" }, max: { parameter: "2026-W19" } },
    },

    // -------------------------------------------------------------- color
    badgeColor: {
      kind: ElementKind.Color,
      toPayload: (value) => value,
      rules: { type: { message: "Pick a color" } }, // built in: #rrggbb (a picker can't break it, setValue can)
    },

    // -------------------------------------------------------------- checked
    acceptsTerms: {
      kind: ElementKind.Checkbox,
      toPayload: (checked) => checked,
      rules: {
        required: { parameter: true, message: "You must accept the terms" },
      },
    },
    isCompany: {
      kind: ElementKind.Checkbox,
      toPayload: (checked) => checked,
    },

    // -------------------------------------------------------------- conditional
    companyName: {
      kind: ElementKind.Text,
      toPayload: optionalText,
      customRules: [
        {
          // Conditionally required: custom rules run even when the field is empty.
          name: "requiredForCompanies",
          validate: (value, { isCompany }) =>
            !isCompany
              ? ValidationResultEnum.NotApplicable
              : result(value !== ""),
          message: "Company name is required for company registrations",
        },
      ],
    },
    vatNumber: {
      kind: ElementKind.Text,
      canDisable: true, // compiles because `vatNumber?: string` accepts undefined
      toPayload: optionalText,
      rules: {
        required: { parameter: true },
        pattern: { parameter: "[A-Z]{2}[0-9]{8,12}" },
      },
      // ⚠ DX: "required, but only while enabled" is expressed by the element's `disabled`
      //   attribute (browser semantics), not by config. The app must render
      //   `disabled={!isCompany}`, so the rule lives half in the config and half in the template.
    },

    // -------------------------------------------------------------- files
    cv: {
      kind: ElementKind.File,
      toPayload: (files) => files[0],
      rules: {
        accept: { parameter: ".pdf,application/pdf", message: "PDF only" },
        pattern: {
          parameter: "[^/\\\\]{1,100}",
          message: "File name too long",
        },
      },
    },
    studentProof: {
      kind: ElementKind.File,
      toPayload: (files) => files[0],
      rules: { accept: { parameter: "image/*,.pdf" } },
      customRules: [
        {
          name: "requiredForStudents",
          validate: (files, { ticketType }) =>
            ticketType !== "student"
              ? ValidationResultEnum.NotApplicable
              : result(files.length > 0),
          message: "Student tickets need a proof of enrollment",
        },
      ],
    },

    // -------------------------------------------------------------- options
    ticketType: {
      kind: ElementKind.RadioGroup,
      // ⚠ DX: the value is a `string`. The built-in `type` check guarantees it's one of the
      //   rendered options, but the compiler can't know that, so I need a type guard and a fallback.
      toPayload: (value) => (isTicketType(value) ? value : "standard"),
      rules: { required: { parameter: true, message: "Choose a ticket" } },
    },
    workshops: {
      kind: ElementKind.CheckboxGroup,
      toPayload: (selected) => [...selected],
      rules: {
        required: { parameter: true },
        minLength: { parameter: 1 },
        maxLength: { parameter: 3, message: "Three workshops max" },
        type: { message: "That workshop is no longer available" },
      },
    },
    country: {
      kind: ElementKind.Select,
      toPayload: (value) => value,
      // the placeholder <option value="">Choose…</option> counts as "nothing selected"
      rules: { required: { parameter: true, message: "Choose a country" } },
    },
    languages: {
      kind: ElementKind.SelectMultiple,
      toPayload: (selected) => [...selected],
      rules: { maxLength: { parameter: 4 } },
    },
  },
});

/** The form's full type. Each state change returns this same type. */
type RegistrationForm = typeof registrationForm;

type FieldsOf<Form> = Form extends TypedForm<Registration, DomElements, infer Fields> ? Fields : never;

/** The element each field is read from, decided by its kind: `country` → HTMLSelectElement. */
type ElementOf<K extends keyof Registration> = ElementFor<
  Registration,
  DomElements,
  FieldsOf<RegistrationForm>,
  K
>;

// ============================================================================================
// PART B: a plain-DOM integration (what a framework package writes, once, for every app)
// ============================================================================================

/** How the form keeps the ability to focus a live element without reading it. */
function handleOf(el: HTMLElement): ElementHandle {
  return { focus: (o) => el.focus(o), blur: () => el.blur() };
}

/** One reader per tag: reads the element ONCE into a frozen snapshot. */
function domAdapters(): FrameworkAdapters<DomElements> {
  return {
    input: (el) =>
      new ElementAdapter(
        {
          disabled: el.disabled,
          type: el.type, // checked against the declared kind: a mismatch throws (scenario 14)
          value: el.value,
          badInput: el.validity.badInput,
          checked: el.checked,
          files: Array.from(el.files ?? []), // ⚠ see the iterable note at the top
        },
        handleOf(el),
      ),
    textarea: (el) =>
      new ElementAdapter(
        { disabled: el.disabled, value: el.value },
        handleOf(el),
      ),
    select: (el) =>
      new ElementAdapter(
        {
          disabled: el.disabled,
          multiple: el.multiple,
          options: Array.from(el.options).map((o) => ({
            value: o.value,
            selected: o.selected,
            disabled: o.disabled,
          })),
        },
        handleOf(el),
      ),
  };
}

/**
 * The integration's "store". Each state change returns a new form, or THE SAME instance when
 * nothing changed, so `next === form` is enough to skip a re-render. React would use `useState`,
 * Vue a `shallowRef`, Svelte a store. All of them compare by reference.
 */
let form: RegistrationForm = registrationForm;
const listeners = new Set<(f: RegistrationForm) => void>();

function commit(next: RegistrationForm): void {
  if (next === form) return; // nothing changed → no render
  form = next;
  listeners.forEach((listen) => listen(form));
}

/**
 * Wires one element to one field. A framework package would do this in its `useField`/directive.
 * Returns the "unmount" function.
 */
function bind<K extends keyof Registration>(
  field: K,
  el: ElementOf<K>,
): () => void {
  const onChange = () => commit(form.updateField(field, el));
  const onFocus = () => commit(form.markFocused(field));
  const onBlur = () => commit(form.markBlurred(field)); // blur also marks the field as touched

  // Mount: the first snapshot. It becomes `initialValue`, unless `patchValue` already set one.
  commit(form.updateField(field, el));

  el.addEventListener("input", onChange); //  text-like, range, textarea
  el.addEventListener("change", onChange); // checkbox, radio, select, file, date pickers
  el.addEventListener("focus", onFocus);
  el.addEventListener("blur", onBlur);

  return () => {
    el.removeEventListener("input", onChange);
    el.removeEventListener("change", onChange);
    el.removeEventListener("focus", onFocus);
    el.removeEventListener("blur", onBlur);
    // Unmount: groups drop this option; other kinds keep their value (and are still validated).
    commit(form.removeElement(field, el));
  };
}

// ⚠ DX: `bind` listens to both "input" and "change", so a text field is updated twice per
//   keystroke+blur. That's harmless only because the second update returns the same instance
//   (same snapshot → `this`). Worth a test: `updateField` with an identical snapshot returns `this`.

// ============================================================================================
// PART C: rendering a field from its control (what a framework hook does on each render)
// ============================================================================================

/** The messages to show under a field. */
function visibleErrors<K extends ElementKind>(
  control: FormControl<K>,
): string[] {
  // Common UX: don't shout at the user before they've left the field.
  if (!control.isTouched) return [];

  const { errorsState, customErrors } = control.validationState;
  const failed = (e: ErrorState | undefined): e is ErrorState =>
    e?.isValid === ValidationResultEnum.Invalid;

  // ⚠ DX: `errorsState` is a Partial<Record<rule, ErrorState>>, so `Object.values` gives
  //   `ErrorState | undefined`. Fine, but every integration will write this same loop.
  //   A `control.errors: ErrorState[]` (only the Invalid ones, rules first, then custom) would help.
  return [...Object.values(errorsState), ...Object.values(customErrors)]
    .filter(failed)
    .map((e) => e.message ?? defaultMessage(e));
}

/** Messages the library didn't get: keyed by the browser's ValidityState names. */
function defaultMessage(e: ErrorState): string {
  switch (e.type) {
    case "valueMissing":
      return "Required";
    case "tooShort":
      return "Too short";
    case "tooLong":
      return "Too long";
    case "rangeUnderflow":
      return "Too low";
    case "rangeOverflow":
      return "Too high";
    case "stepMismatch":
      return "Invalid step";
    case "patternMismatch":
      return "Invalid format";
    case "typeMismatch":
      return "Invalid value";
    case "badInput":
      return "Can't read this value";
    default:
      return "Invalid";
  }
}

/** What a template renders for the `age` field. */
function renderAge(f: RegistrationForm) {
  const age = f.controls.age;
  return {
    // `attributes` are the rules as HTML attributes, so the browser's own UI agrees with the
    // library: { name: "age", type: "number", required: true, min: 18, max: 120, step: 1 }
    ...age.attributes,
    value: age.value, // a number: the same value `setValue` takes
    disabled: age.isDisabled,
    "aria-invalid":
      age.validationState.isValid === ValidationResultEnum.Invalid,
    errors: visibleErrors(age),
  };
}

/** A group renders one element per option. Each option is bound separately. */
function renderWorkshops(
  f: RegistrationForm,
  options: { value: string; vipOnly: boolean }[],
) {
  const ws = f.controls.workshops;
  const isVip = f.controls.ticketType.value === "vip";
  return options
    .filter((o) => !o.vipOnly || isVip) // the VIP option UNMOUNTS when the ticket isn't VIP (scenario 11)
    .map((o) => ({
      ...ws.attributes,
      value: o.value,
      checked: ws.value.includes(o.value),
    }));
}

/** The submit button. */
function renderSubmit(f: RegistrationForm) {
  return {
    // Undefined/NotApplicable/Valid all count as passing; only Invalid blocks.
    disabled: false, // UX choice: keep it enabled and explain on click (scenario 16)
    label: f.hasChanged ? "Save changes" : "Register",
  };
}

// ============================================================================================
// PART D: scenarios. Each one shows the calls and the EXPECTED state as `// →` comments.
//         Each `// →` is a candidate test for the red/green cycle.
// ============================================================================================

declare const $: <K extends keyof Registration>(
  field: K,
  option?: string,
) => ElementOf<K>;
// `$("age")` stands for "the <input> rendered for age". Its `value`/`checked` is set by the user.

/** 1. Fresh form, nothing mounted yet. */
function scenario01_initialState() {
  const f = registrationForm;
  f.isTouched; //                                   → false
  f.hasChanged; //                                  → false
  f.controls.fullName.validationState.isValid; //   → Invalid (required + empty: required always runs)
  f.controls.website.validationState.isValid; //    → Undefined (nothing configured, empty)
  f.controls.phone.validationState.isValid; //      → NotApplicable (pattern configured, but empty)
  f.isValid; //                                     → Invalid (Invalid wins over everything)
  f.getPayload(); //                                → undefined (because isValid is Invalid)
  f.getPartialPayload(); //                         → an object: invalid fields are undefined
  visibleErrors(f.controls.fullName); //            → [] (not touched yet, nothing shown)
}

/** 2. Editing an existing registration: load server data BEFORE the elements mount. */
function scenario02_loadFromServer() {
  const loaded = registrationForm.patchValue({
    fullName: "Ada Lovelace",
    email: "ada@example.com",
    age: 36, //                                     each kind's own value type
    arrivalDate: "2026-05-02", //           time kinds use the input's own format
    acceptsTerms: true,
    ticketType: "vip",
    workshops: ["typescript", "a11y"],
    languages: ["en", "fr"],
  });
  loaded.controls.fullName.initialValue; //         → "Ada Lovelace"
  loaded.controls.fullName.value; //                → "Ada Lovelace" (unchanged fields follow patchValue)
  loaded.hasChanged; //                             → false: patchValue moves the baseline, it's not an edit
  // No element exists yet: each control holds an adapter with no handle.
  loaded.focusField("fullName"); //                 → does nothing (no handle), doesn't throw

  // Then the framework renders `value` into each element and mounts them:
  commit(loaded);
  bind("fullName", $("fullName"));
  form.controls.fullName.initialValue; //           → still "Ada Lovelace": patchValue wins over the first snapshot
}

/** 3. A new registration: the first snapshot of each element becomes its initialValue. */
function scenario03_mountEmpty() {
  bind("badgeColor", $("badgeColor")); //            the browser's color input starts at "#000000"
  form.controls.badgeColor.initialValue; //          → "#000000"
  form.controls.badgeColor.hasChanged; //            → false
  form.controls.badgeColor.validationState.isValid; // → Valid (built-in type check passes)

  bind("experienceLevel", $("experienceLevel")); //  a range starts at the middle: "3"
  form.controls.experienceLevel.validationState.isValid; // → Valid (a range is never empty)
}

/** 4. Typing, focus and blur. */
function scenario04_typingFocusBlur() {
  const el = $("fullName");
  bind("fullName", el);

  commit(form.markFocused("fullName"));
  form.controls.fullName.isFocused; //               → true
  form.controls.fullName.isTouched; //               → false (focus alone doesn't touch)

  el.value = "A"; //                                 the user types (the "input" event calls updateField)
  form.controls.fullName.validationState.errorsState.minLength?.isValid; // → Invalid
  visibleErrors(form.controls.fullName); //          → [] : still not touched

  commit(form.markBlurred("fullName"));
  form.controls.fullName.isFocused; //               → false
  form.controls.fullName.isTouched; //               → true
  visibleErrors(form.controls.fullName); //          → ["Too short"]

  // Same state twice → same instance → no re-render:
  const before = form;
  form.markBlurred("fullName") === before; //        → true
  form.markTouched("fullName") === before; //        → true (already touched)
}

/** 5. A number the browser can't parse. */
function scenario05_badInput() {
  const el = $("age");
  bind("age", el);
  // The user types "1e". The browser reports value "" and validity.badInput = true.
  // `control.input` is gone: validators receive `value`, and `badInput` travels in their context.
  form.controls.age.value; //                        → NaN (what `toPayload` receives)
  form.controls.age.validationState.errorsState.required?.isValid; // → Valid: badInput counts as a value
  form.controls.age.validationState.errorsState.type?.isValid; //     → Invalid ("Not a number")
  form.controls.age.validationState.errorsState.min?.isValid; //      → NotApplicable: there is no readable value to compare
  // Same as the browser, which reports only the unreadable input.
}

/** 6. Cross-field: confirm password, then change the password AFTER it. */
function scenario06_crossField() {
  bind("password", $("password"));
  bind("confirmPassword", $("confirmPassword"));

  commit(
    form.setValue({
      password: "secret12",
      confirmPassword: "secret12",
    }),
  );
  form.controls.confirmPassword.validationState.customErrors.matchesPassword
    ?.isValid; // → Valid

  // The user edits the password. Every custom rule re-runs after any value change:
  $("password").value = "secret123";
  form.controls.confirmPassword.validationState.customErrors.matchesPassword
    ?.isValid; // → Invalid
  // ...even though confirmPassword's own element didn't change. Its control is a NEW instance;
  // controls without custom rules (fullName, age...) keep the SAME instance (structural sharing).

  // An invalid field still gives its payload value: "short" fails minLength, but the
  // custom rule receives "short" and compares normally.
  commit(
    form.setValue({
      password: "short",
      confirmPassword: "short",
    }),
  );
  form.controls.password.validationState.isValid; //                                   → Invalid
  form.controls.confirmPassword.validationState.customErrors.matchesPassword
    ?.isValid; // → Valid
}

/** 7. Dates: limits in the input's own format, and a cross-field order check. */
function scenario07_dates() {
  commit(form.setValue({ arrivalDate: "2026-04-28" }));
  form.controls.arrivalDate.validationState.errorsState.min?.isValid; // → Invalid ("The conference starts on May 1st")

  commit(
    form.setValue({
      arrivalDate: "2026-05-03",
      departureDate: "2026-05-02",
    }),
  );
  form.controls.departureDate.validationState.customErrors.afterArrival
    ?.isValid; // → Invalid

  commit(form.setValue({ arrivalDate: "" }));
  form.controls.departureDate.validationState.customErrors.afterArrival
    ?.isValid; // → NotApplicable
  //  (the custom rule got `Invalid Date` from arrival's toPayload and chose NotApplicable)
}

/** 8. Overnight time window (min > max). */
function scenario08_overnightTime() {
  const check = (v: string) => {
    commit(form.setValue({ checkInTime: v }));
    return form.controls.checkInTime.validationState.isValid;
  };
  check("21:30"); // → Valid   (after min)
  check("01:15"); // → Valid   (before max, past midnight)
  check("02:00"); // → Valid   (bounds are inclusive)
  check("12:00"); // → Invalid (both `min` and `max` fail, as in the browser)
}

/** 9. Conditional fields: company name (custom rule) and VAT number (disabled element). */
function scenario09_conditional() {
  bind("isCompany", $("isCompany"));
  bind("companyName", $("companyName"));
  bind("vatNumber", $("vatNumber")); //             rendered with disabled={!isCompany} → disabled now

  form.controls.companyName.validationState.isValid; // → NotApplicable (custom rule says so: not a company)
  form.controls.vatNumber.isDisabled; //               → true
  form.controls.vatNumber.validationState.isValid; //  → NotApplicable (disabled: required is skipped too)
  form.getPartialPayload().vatNumber; //               → undefined

  $("isCompany").checked = true; //                   "change" event → updateField
  form.controls.companyName.validationState.isValid; // → Invalid: custom rules re-run after any change
  // The framework re-renders vatNumber enabled; the element changed, so the integration must
  // report it. ⚠ DX: no DOM event fires when `disabled` changes. The integration must call
  // `updateField` after render for elements whose attributes it changed.
  commit(form.updateField("vatNumber", $("vatNumber")));
  form.controls.vatNumber.validationState.isValid; //  → Invalid (enabled, required, empty)
}

/** 10. Radio group: only the NEWLY checked radio fires an event. */
function scenario10_radioGroup() {
  for (const t of ["standard", "vip", "student"])
    bind("ticketType", $("ticketType", t)); // 3 elements, 1 field
  // the validators\' context lists the options: // → ["standard", "vip", "student"]

  $("ticketType", "vip").checked = true;
  $("ticketType", "student").checked = true; //       the browser unchecks "vip" but fires NO event on it
  form.controls.ticketType.value; //                  → "student": the control unchecked "vip" itself

  // Dependent file field becomes required:
  form.controls.studentProof.validationState.customErrors.requiredForStudents
    ?.isValid; // → Invalid
}

/** 11. Checkbox group whose options mount and unmount. */
function scenario11_dynamicOptions() {
  const unbindVip = bind("workshops", $("workshops", "vip-dinner"));
  bind("workshops", $("workshops", "typescript"));
  $("workshops", "vip-dinner").checked = true;
  form.controls.workshops.value; //                   → ["vip-dinner"]

  // The user switches to a standard ticket; the template stops rendering the VIP option:
  unbindVip(); //                                     → removeElement("workshops", <vip input>)
  // the validators\' context lists the options: // → ["typescript"]
  form.controls.workshops.value; //                   → []? 💬 the option is gone, so is its value
  form.controls.workshops.validationState.isValid; // → Invalid (required: nothing selected)
}

/** 12. Select with a placeholder. */
function scenario12_placeholder() {
  bind("country", $("country")); //                   <option value="" selected>Choose…</option> + countries
  form.controls.country.value; //                     → "" (that's what the element holds)
  form.controls.country.validationState.errorsState.required?.isValid; // → Invalid: "" counts as nothing
  form.controls.country.validationState.errorsState.type?.isValid; //     → NotApplicable (empty)
}

declare const openAboutYou: () => void;

/** 13. A field that is not rendered is still validated. */
function scenario13_hiddenSection() {
  const unbind = bind("bio", $("bio"));
  $("bio").value = "x".repeat(600);
  unbind(); //                                        the user collapsed the "About you" section
  form.controls.bio.value; //                         → "xxx…" kept
  form.controls.bio.validationState.isValid; //       → Invalid: still blocks submit
  const { focused, skipped } = form.focusFirstInvalid();
  // If `bio` is the only invalid field: focused → undefined, skipped → ["bio"].
  // The user can't see what is wrong, so the app has to open that section:
  if (focused === undefined && skipped.includes("bio")) openAboutYou();
}

/** 14. Wiring mistakes are caught at runtime when types can't see them. */
function scenario14_wiringErrors() {
  // The template rendered <input type="text"> for the email field:
  form.updateField("email", $("email")); //           → throws: snapshot type "text" ≠ kind "input:email"

  // The template disabled a field that didn't declare canDisable:
  form.updateField("age", $("age")); //               → throws if the <input> is disabled
}

/** 15. Programmatic values: a "same as arrival" button, a value from the URL, a bad color. */
function scenario15_programmatic() {
  commit(
    form.setValue({
      departureDate: form.controls.arrivalDate.value,
    }),
  );
  form.controls.departureDate.hasChanged; //          → true (setValue never moves initialValue)

  commit(form.patchValue({ referralCode: "ABC-1234" })); // from ?ref=ABC-1234
  form.controls.referralCode.hasChanged; //           → false (patchValue moves the baseline)

  commit(form.setValue({ badgeColor: "red" })); // a picker can't do this; code can
  form.controls.badgeColor.validationState.errorsState.type?.isValid; // → Invalid ("Pick a color")
}

/** 16. Submit. */
async function scenario16_submit(send: (r: Registration) => Promise<void>) {
  commit(form.markAllTouched()); //                   every error becomes visible
  if (form.isValid === ValidationResultEnum.Invalid) {
    form.focusFirstInvalid({ preventScroll: false }); // in the order of `fields`: fullName first (unrendered fields: scenario 13)
    return;
  }
  const payload = form.getPayload(); //               Registration | undefined
  if (payload) await send(payload); //                not undefined here, but the type still says so
  // ⚠ DX: after checking isValid, I still need `if (payload)`. A single
  //   `getPayload(): { ok: true; payload } | { ok: false; firstInvalid: keyof Registration }`
  //   would remove the double check. Or keep it simple: `getPayload()` alone is enough.
}

/** 17. Autosave a draft while the form is invalid. */
function scenario17_draft(save: (d: Partial<Registration>) => void) {
  const draft = form.getPartialPayload(); //          every key present; invalid/disabled → undefined
  save(draft);
  // ⚠ DX: an invalid field is dropped from the draft, so a half-typed email is lost on reload.
  //   For drafts, the raw `value` of each control might be more useful than the payload.
}

/** 18. Cancel: back to the loaded data. */
function scenario18_reset() {
  commit(form.reset());
  form.hasChanged; //                                 → false
  form.isTouched; //                                  → false
  form.controls.fullName.isFocused; //                → unchanged (reset keeps focus: the element still has it)
  // The framework renders each `value` back into its element. That render does NOT need to call
  // updateField: the snapshot already says what the element will show.
}

// ============================================================================================
// PART E: compile-time guarantees. Every block here is a mistake that must not compile.
// ============================================================================================

function compileTimeGuarantees() {
  createTypedForm<Pick<Registration, "country" | "languages">>()({
    adapters: domAdapters(),
    // @ts-expect-error ❌ a field of the DTO has no config (`languages` is missing)
    fields: {
      country: {
        kind: ElementKind.Select,
        toPayload: (value) => value,
      },
    },
  });

  createTypedForm<Pick<Registration, "age">>()({
    adapters: domAdapters(),
    fields: {
      // @ts-expect-error ❌ toPayload returns a string, but the DTO says number
      age: { kind: ElementKind.Number, toPayload: (value) => String(value) },
    },
  });

  createTypedForm<Pick<Registration, "age">>()({
    adapters: domAdapters(),
    fields: {
      age: {
        kind: ElementKind.Number,
        toPayload: (value) => value,
        // @ts-expect-error ❌ `minLength` is a text rule; number kinds take min/max/step/type
        rules: { minLength: { parameter: 1 } },
      },
    },
  });

  createTypedForm<Pick<Registration, "email">>()({
    adapters: domAdapters(),
    fields: {
      email: {
        kind: ElementKind.Email,
        // @ts-expect-error ❌ canDisable on a REQUIRED DTO field: a disabled field would be undefined in the payload
        canDisable: true,
        toPayload: (value) => value,
      },
    },
  });

  createTypedForm<Pick<Registration, "password" | "confirmPassword">>()({
    adapters: domAdapters(),
    fields: {
      password: { kind: ElementKind.Password, toPayload: (value) => value },
      confirmPassword: {
        kind: ElementKind.Password,
        toPayload: (value) => value,
        customRules: [
          {
            name: "self",
            // @ts-expect-error ❌ a field isn't in its own dependencies: it gets its value as the first parameter
            validate: (value, { confirmPassword }) => result(value === confirmPassword),
          },
        ],
      },
    },
  });

  createTypedForm<Pick<Registration, "age">>()({
    adapters: domAdapters(),
    fields: {
      age: { kind: ElementKind.Number, toPayload: (value) => value },
      // @ts-expect-error ❌ `agee` is not a field of the DTO
      agee: { kind: ElementKind.Number, toPayload: (value: number) => value },
    },
  });

  // @ts-expect-error ❌ wrong value type: `age` holds a number
  form.setValue({ age: "36" });

  // @ts-expect-error ❌ wrong element: `country` is read from a <select>, not an <input>
  form.updateField("country", $("age"));

  // @ts-expect-error ❌ not a field of the DTO
  form.markTouched("nickname");

  // @ts-expect-error ❌ `errorsState` keys are the rules of the kind: checkboxes have no `minLength`
  form.controls.acceptsTerms.validationState.errorsState.minLength;
}

// Keep the compiler from flagging the demo functions as unused.
export const scenarios = [
  scenario01_initialState,
  scenario02_loadFromServer,
  scenario03_mountEmpty,
  scenario04_typingFocusBlur,
  scenario05_badInput,
  scenario06_crossField,
  scenario07_dates,
  scenario08_overnightTime,
  scenario09_conditional,
  scenario10_radioGroup,
  scenario11_dynamicOptions,
  scenario12_placeholder,
  scenario13_hiddenSection,
  scenario14_wiringErrors,
  scenario15_programmatic,
  scenario16_submit,
  scenario17_draft,
  scenario18_reset,
  compileTimeGuarantees,
  renderAge,
  renderWorkshops,
  renderSubmit,
];
