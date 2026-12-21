import {
  CanDisable,
  CheckboxGroupControl,
  ControlInit,
  ControlState,
  ControlValueFor,
  CustomRule,
  ElementAdapter,
  ElementKind,
  FormControl,
  HeldFor,
  InputSnapshot,
  RulesFor,
  SelectSnapshot,
  TagFor,
  TextareaSnapshot,
} from "../src";

const held: HeldFor<ElementKind.CheckboxGroup> = [];
const rules: RulesFor<ElementKind.CheckboxGroup> = {
  required: {
    parameter: true,
  },
};
const init: ControlInit<ElementKind.CheckboxGroup> = {
  kind: ElementKind.CheckboxGroup,
  canDisable: true,
  name: "dsadasd",
  customRules: [],
};

const chekboxGroup = new CheckboxGroupControl(held, rules, init);

chekboxGroup.setValue([]);

export type InputAdapter = ElementAdapter<InputSnapshot>;
export type TextareaAdapter = ElementAdapter<TextareaSnapshot>;
export type SelectAdapter = ElementAdapter<SelectSnapshot>;

interface ElementsByTag {
  readonly input: unknown;
  readonly textarea: unknown;
  readonly select: unknown;
}

export interface FrameworkAdapters<Elements extends ElementsByTag> {
  input(element: Elements["input"]): InputAdapter;
  textarea(element: Elements["textarea"]): TextareaAdapter;
  select(element: Elements["select"]): SelectAdapter;
}

type FieldsConfig<Payload> = {
  readonly [K in keyof Payload]-?: FieldConfigFor<Payload, K>;
};

interface FieldConfig<
  Payload,
  K extends keyof Payload,
  Kind extends ElementKind,
> {
  readonly kind: Kind;
  /** Turns the control's value (typed by `kind`) into the type the payload declares for this field. */
  toPayload(value: ControlValueFor<Kind>): Payload[K];
  /** Only the rules of this kind's validation set. */
  readonly rules?: RulesFor<Kind>;
  readonly customRules?: readonly CustomRule<Payload, K, Kind>[];
  /**
   * Declares that this field's element may be disabled. A disabled field is `NotApplicable`, does
   * not block the form, and is `undefined` in the payload. If an element arrives disabled without
   * this flag, `updateField` throws.
   */
  readonly canDisable?: CanDisable<Payload, K>;
}

type FieldConfigFor<Payload, K extends keyof Payload> = {
  [Kind in ElementKind]: FieldConfig<Payload, K, Kind>;
}[ElementKind];

interface TypedFormConfig<Payload, Elements extends ElementsByTag> {
  /** Supplied by the framework package. */
  readonly adapters: FrameworkAdapters<Elements>;
  readonly fields: FieldsConfig<Payload>;
}

export type KindOf<Field> = Field extends {
  readonly kind: infer Kind extends ElementKind;
}
  ? Kind
  : never;

/** One control per payload key, typed by the `kind` that key was configured with. */
export type ControlsOf<Fields> = {
  readonly [K in keyof Fields]: FormControl<KindOf<Fields[K]>>;
};

type FormControls<Payload, Kind extends ElementKind> = {
  [K in keyof Payload]: FormControl<Kind>;
};

type test<Payload, Elements extends ElementsByTag> = TypedFormConfig<
  Payload,
  Elements
>["fields"];

export class TypedForm<
  Payload,
  Elements extends ElementsByTag,
  Fields extends FieldsConfig<Payload>, // no default: `new TypedForm<A, B>(…)` no longer compiles
> {
  constructor(
    private readonly config: TypedFormConfig<Payload, Elements> & {
      readonly fields: Fields;
    },
    private readonly controlsState?: ControlsOf<Fields>,
  ) {}

  get controls(): ControlsOf<Fields> {
    throw new Error("Not implemented");
  }

  setValue(_values: {
    readonly [K in keyof Payload]?: ControlValueFor<KindOf<Fields[K]>>;
  }): this {
    throw new Error("Not implemented");
  }

  updateField<K extends keyof Payload>(
    _field: K,
    _element: Elements[TagFor<KindOf<Fields[K]>>],
  ): this {
    throw new Error("Not implemented");
  }
}

interface TestPayload {
  name: string;
  hobbies: string[];
}

interface DomElements {
  input: HTMLInputElement;
  textarea: HTMLTextAreaElement;
  select: HTMLSelectElement;
}

export interface ElementHandle {
  focus(options?: FocusOptions): void;
  blur(): void;
}

function handleOf(el: HTMLElement): ElementHandle {
  return { focus: (o) => el.focus(o), blur: () => el.blur() };
}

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

const form = createTypedForm<TestPayload>()({
  adapters: domAdapters(),
  fields: {
    name: {
      kind: ElementKind.Text,
      toPayload: (e) => e,
    },
    hobbies: {
      kind: ElementKind.CheckboxGroup,
      toPayload: () => [],
    },
  },
});

// form.controls.name    → FormControl<ElementKind.Text>
// form.controls.hobbies → FormControl<ElementKind.CheckboxGroup>
const nameControl = form.controls.name.initialValue;
const hobbiesControl = form.controls.hobbies.value;

const x = {
  name: {
    kind: ElementKind.Text,
    toPayload: () => "",
  },
  hobbies: {
    kind: ElementKind.CheckboxGroup,
    toPayload: () => [],
  },
} as const;

type Y = { [k in keyof typeof x]: (typeof x)[k]["kind"] };

const X: Y = { name: ElementKind.Text, hobbies: ElementKind.CheckboxGroup };

// ============================================================================================
// DECIDED (#1, #8): ElementKind enum + createTypedForm<Payload>()({ adapters, fields })
// Hover over the variables to see their types. Each @ts-expect-error marks a mistake that
// TypeScript catches: delete the comment to see the error.
// ============================================================================================

// ---- What the library exports

/**
 * You give `Payload`; TypeScript infers `Elements` and the exact `fields`. It can't infer some
 * type arguments while others are given in the same call, hence the extra `()`.
 */
export function createTypedForm<Payload>() {
  return <
    Elements extends ElementsByTag,
    const Fields extends FieldsConfig<Payload>,
  >(config: {
    readonly adapters: FrameworkAdapters<Elements>;
    readonly fields: Fields;
  }): TypedForm<Payload, Elements, Fields> =>
    new TypedForm<Payload, Elements, Fields>(config);
}

// ---- What an app writes

interface SignUp {
  email: string;
  age: number;
  hobbies: string[];
  startDate: Date;
}

const signUpForm = createTypedForm<SignUp>()({
  adapters: domAdapters(),
  fields: {
    email: {
      kind: ElementKind.Email,
      toPayload: (value) => value.trim(), // value: string
      // #2: the text rules (required, minLength…) plus the built-in format check, `type`
      rules: {
        required: { parameter: true },
        maxLength: { parameter: 100 },
        type: { message: "That doesn't look like an email" },
      },
    },
    age: {
      kind: ElementKind.Number,
      toPayload: (value) => value, // value: number
      rules: { min: { parameter: 18, message: "Adults only" } },
    },
    hobbies: {
      kind: ElementKind.CheckboxGroup,
      toPayload: (value) => [...value], // value: readonly string[]
    },
    startDate: {
      kind: ElementKind.Date,
      toPayload: (value) => new Date(value), // value: string, payload: Date
    },
  },
});

// ---- Using it (inside a function, because the methods are stubs that throw)

export function useSignUpForm(input: HTMLInputElement, textarea: HTMLTextAreaElement) {
  // Reading
  const email = signUpForm.controls.email.value; //         string
  const age = signUpForm.controls.age.value; //             number
  const hobbies = signUpForm.controls.hobbies.value; //     readonly string[]
  const startDate = signUpForm.controls.startDate.value; // string: what the input holds, not the Date

  // Writing
  signUpForm.setValue({ age: 36, startDate: "2026-05-02" });
  signUpForm.controls.age.setValue(36);
  // @ts-expect-error ❌ age holds a number
  signUpForm.setValue({ age: "36" });
  // @ts-expect-error ❌ a date input holds a string
  signUpForm.controls.startDate.setValue(new Date());

  // Elements
  signUpForm.updateField("email", input);
  // @ts-expect-error ❌ email is an <input>, not a <textarea>
  signUpForm.updateField("email", textarea);

  return { email, age, hobbies, startDate };
}

// ---- Fields declared separately: `satisfies` keeps the types

const loginFields = {
  user: { kind: ElementKind.Text, toPayload: (value) => value },
} satisfies FieldsConfig<{ user: string }>;

export const loginForm = createTypedForm<{ user: string }>()({
  adapters: domAdapters(),
  fields: loginFields,
});

// ---- Mistakes in the config

export const wrongRule = createTypedForm<{ user: string }>()({
  adapters: domAdapters(),
  fields: {
    user: {
      kind: ElementKind.Text,
      toPayload: (value) => value,
      // @ts-expect-error ❌ `min` is not a rule for text
      rules: { min: { parameter: 1 } },
    },
  },
});

export const missingField = createTypedForm<{ user: string }>()({
  adapters: domAdapters(),
  // @ts-expect-error ❌ `user` is missing
  fields: {},
});

// @ts-expect-error ❌ without the default generic, this can't silently lose the types
export type LosesTypes = TypedForm<SignUp, DomElements>;
