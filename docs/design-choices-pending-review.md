# Design choices pending review

These choices were made while applying the reviewed design (commit `de94fc8`) and were **not** part of the decisions made during the review. Each one lists what was done, why, and the alternatives. Write your decision under each one; the changes will go into a new commit.

---

## 1. `createTypedForm` is called in two steps

**Done:** a form with per-kind typing is created with `createTypedForm<User, Elements>()({ adapters, fields })`.

**Why:** TypeScript can't infer some type arguments while others are given explicitly. With `new TypedForm<User, Elements>(config)`, the field kinds can't be inferred. Without that inference, the agreed per-kind typing (rules, `setValue` values and the `updateField` element type) doesn't work. `createTypedForm` is the only function with a real body; everything else is a stub.

**Alternatives:**
- a. Infer `Payload` from the `toPayload` return types, so a single call (`createTypedForm({ adapters, fields })`) is enough. You would no longer write the DTO type explicitly.
- b. `new TypedForm<User, Elements, typeof fields>(...)`, with the fields declared in a separate `const`. It's more verbose.

**Your decision:**

---

## 2. Email and url validations reuse the text rules without inheriting from `TextValidations`

**Done:** `SpecificPatternValidations extends ValidationsTemplate<SpecificPatternRules>`, and its strategies are `{ ...textStrategies, type: EmailType }`. The text strategies are shared through the exported `textStrategies` object, so nothing is copied.

**Why:** the review agreed that `SpecificPatternValidations` would extend `TextValidations`. A subclass can't add the `type` key to its parent's typed rules (`TextValidations` is fixed to `TextRules`).

**Alternatives:**
- a. Make `TextValidations` generic (`TextValidations<R extends TextRules>`). That requires casts inside the class, which goes against the "no `any`" rule's intent.
- b. Keep the current approach (reuse through composition).

**Your decision:**

---

## 3. `pattern` stays on number and color

**Done:** `NumberRules` and `ColorRules` keep `pattern`, as in the old README.

**Why:** they were kept so as not to remove rules you had documented. The browser ignores `pattern` on number and color inputs, so it's a library-only rule and the native UI never reflects it.

**Alternatives:**
- a. Remove `pattern` from both, to follow the browser strictly.
- b. Keep it.

**Your decision:**

---

## 4. `tel` uses `TextValidations` directly

**Done:** `input:tel` maps to `TextValidations` (required, minLength, maxLength, pattern), with no built-in `type` check.

**Why:** step 6a decided that tel has no built-in format check, as in the browser, so it's exactly the text rules. Only email and url use `SpecificPatternValidations`.

**Alternatives:**
- a. A `TelValidations` with a built-in check (for example E.164). That isn't browser behavior.
- b. Keep it as is.

**Your decision:**

---

## 5. Dependency values are typed for every other field

**Done:** `validate(input, deps)` types `deps` as optional values of **every** other field, not only those in `dependsOn`. For example, with `dependsOn: ["password"]`, the compiler also lets you read `deps.email`, which is `undefined` at runtime.

**Why:** narrowing `deps` to exactly the fields listed in `dependsOn` needs a type parameter for each validator, which an array of validators can't infer.

**Alternatives:**
- a. A helper per validator, `validator({ dependsOn: ["password"], validate: (input, { password }) => … })`, that infers the exact fields.
- b. Keep it as is (simpler, less precise).

**Your decision:**

---

## 6. Removed the `formControlI` and `TypedFormI` interfaces, and added `value` and `kind` to the control

**Done:**
- The classes `FormControl` and `TypedForm` now define the contract themselves.
- `FormControl` gained `value` (the current value, in the same shape `setValue` accepts) and `kind`.

**Why:** the interfaces repeated the class signatures. `value` is what a framework hook renders from, since `bind()` was removed and the control no longer has `payloadValue`.

**Alternatives:**
- a. Restore the interfaces (useful for mocking in tests, or for alternative implementations).
- b. Keep it as is.

**Your decision:**

---

## 7. `kindRegistry` is checked against a type-level map

**Done:** `KindRulesMap` (in `src/kind/types.ts`) lists the rules of each kind. The runtime `kindRegistry` is typed `{ [K in ElementKind]: KindDefinition<K> }`. Adding a kind without wiring it into the registry, or wiring the wrong validation set, fails to compile.

**Why:** the review agreed that a single registry would serve both runtime and types. Deriving the types directly from the runtime object doesn't work when a control class is generic (for example `TextControl<K>` for every text kind), because TypeScript would infer the generic's constraint instead of each kind. So there are two declarations, and the compiler keeps them consistent.

**Alternatives:**
- a. Make each control class non-generic, one per kind (for example `EmailControl`), so the types can be derived from the registry alone. That's many more classes.
- b. Keep it as is.

**Your decision:**
