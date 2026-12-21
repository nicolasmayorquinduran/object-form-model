# Design choices pending review

These choices were made while applying the reviewed design (commit `de94fc8`) and were **not** part of the decisions made during the review. Each one lists what was done, why, and the alternatives. Write your decision under each one; the changes will go into a new commit.

---

## 1. `createTypedForm` is called in two steps

**Done:** a form with per-kind typing is created with `createTypedForm<User, Elements>()({ adapters, fields })`.

**Why:** TypeScript can't infer some type arguments while others are given explicitly. With `new TypedForm<User, Elements>(config)`, the field kinds can't be inferred. Without that inference, the agreed per-kind typing (rules, `setValue` values and the `updateField` element type) doesn't work. `createTypedForm` is the only function with a real body; everything else is a stub.

**Alternatives:**
- a. Infer `Payload` from the `toPayload` return types, so a single call (`createTypedForm({ adapters, fields })`) is enough. You would no longer write the DTO type explicitly.
- b. `new TypedForm<User, Elements, typeof fields>(...)`, with the fields declared in a separate `const`. It's more verbose.

**Your decision:** (2026-12-21) Field kinds become an exported `ElementKind` enum (as in `docs/my-experiments.ts`); plain string kinds are not accepted. Forms are created with an exported helper, `createTypedForm<User>()({ adapters, fields })`: only `Payload` is given, and `Elements` and the exact `Fields` are inferred. `TypedForm` gets its third generic (`Fields`) back, without a default, so `new TypedForm<User, Elements>(…)` can't silently lose the per-kind types.

---

## 2. Email and url validations reuse the text rules without inheriting from `TextValidations`

**Done:** `SpecificPatternValidations extends ValidationsTemplate<SpecificPatternRules>`, and its strategies are `{ ...textStrategies, type: EmailType }`. The text strategies are shared through the exported `textStrategies` object, so nothing is copied.

**Why:** the review agreed that `SpecificPatternValidations` would extend `TextValidations`. A subclass can't add the `type` key to its parent's typed rules (`TextValidations` is fixed to `TextRules`).

**Alternatives:**
- a. Make `TextValidations` generic (`TextValidations<R extends TextRules>`). That requires casts inside the class, which goes against the "no `any`" rule's intent.
- b. Keep the current approach (reuse through composition).

**Your decision:** (2026-12-21) Keep it as is (b). `EmailValidations` and `UrlValidations` are subclasses of `SpecificPatternValidations`, which reuses `textStrategies`.

---

## 3. `pattern` stays on number and color

**Done:** `NumberRules` and `ColorRules` keep `pattern`, as in the old README.

**Why:** they were kept so as not to remove rules you had documented. The browser ignores `pattern` on number and color inputs, so it's a library-only rule and the native UI never reflects it.

**Alternatives:**
- a. Remove `pattern` from both, to follow the browser strictly.
- b. Keep it.

**Your decision:** (2026-12-21) Remove `pattern` from number and color (a). Keep it on file, where it checks every file name. Special cases use `customRules`.

---

## 4. `tel` uses `TextValidations` directly

**Done:** `input:tel` maps to `TextValidations` (required, minLength, maxLength, pattern), with no built-in `type` check.

**Why:** step 6a decided that tel has no built-in format check, as in the browser, so it's exactly the text rules. Only email and url use `SpecificPatternValidations`.

**Alternatives:**
- a. A `TelValidations` with a built-in check (for example E.164). That isn't browser behavior.
- b. Keep it as is.

**Your decision:** (2026-12-21) Keep it as is (b). Apps set the phone format with `pattern`.

---

## 5. Dependency values are typed for every other field

**Done:** `validate(input, deps)` types `deps` as optional values of **every** other field, not only those in `dependsOn`. For example, with `dependsOn: ["password"]`, the compiler also lets you read `deps.email`, which is `undefined` at runtime.

**Why:** narrowing `deps` to exactly the fields listed in `dependsOn` needs a type parameter for each validator, which an array of validators can't infer.

**Alternatives:**
- a. A helper per validator, `validator({ dependsOn: ["password"], validate: (input, { password }) => … })`, that infers the exact fields.
- b. Keep it as is (simpler, less precise).

**Your decision:** (2026-12-21) Solved by #9: `dependsOn` is removed, so every other field's value is always passed. `DependencyValues` stops being optional: each value has exactly its payload type.

---

## 6. Removed the `formControlI` and `TypedFormI` interfaces, and added `value` and `kind` to the control

**Done:**
- The classes `FormControl` and `TypedForm` now define the contract themselves.
- `FormControl` gained `value` (the current value, in the same shape `setValue` accepts) and `kind`.

**Why:** the interfaces repeated the class signatures. `value` is what a framework hook renders from, since `bind()` was removed and the control no longer has `payloadValue`.

**Alternatives:**
- a. Restore the interfaces (useful for mocking in tests, or for alternative implementations).
- b. Keep it as is.

**Your decision:** (2026-12-21) Keep it as is (b): no separate interfaces.

---

## 7. `kindRegistry` is checked against a type-level map

**Done:** `KindRulesMap` (in `src/kind/types.ts`) lists the rules of each kind. The runtime `kindRegistry` is typed `{ [K in ElementKind]: KindDefinition<K> }`. Adding a kind without wiring it into the registry, or wiring the wrong validation set, fails to compile.

**Why:** the review agreed that a single registry would serve both runtime and types. Deriving the types directly from the runtime object doesn't work when a control class is generic (for example `TextControl<K>` for every text kind), because TypeScript would infer the generic's constraint instead of each kind. So there are two declarations, and the compiler keeps them consistent.

**Alternatives:**
- a. Make each control class non-generic, one per kind (for example `EmailControl`), so the types can be derived from the registry alone. That's many more classes.
- b. Keep it as is.

**Your decision:** (2026-12-21) A single list, `kinds` in `src/kind/registry.ts`: tag, control, rules and value type of each kind. `KindConfigMap` and `TagFor` are derived from it, and `kindRegistry: KindRegistry = kinds` fails to compile when a kind is missing or wrong. (The "Why" above was wrong: deriving the types from the runtime object does work when each entry carries its types.)

---

## 8. Remove `createTypedForm` and create forms with `new TypedForm(config)`

**Raised by you** in `docs/usage-walkthrough.ts` (next to `registrationForm2`).

**Current:** `createTypedForm<Registration, DomElements>()(config)`. Its only advantage is inference: TypeScript can't infer `Fields` while `Payload` and `Elements` are given explicitly, so the call is split in two.

**Without it:** the config must use `satisfies` (an annotation like `const config: TypedFormConfig<…>` widens every field's `kind` to the union of all kinds and loses every per-kind type), and the third type argument must be written:

```ts
const config = { adapters, fields: { … } } satisfies TypedFormConfig<Registration, DomElements, FieldsConfig<Registration>>;
const form = new TypedForm<Registration, DomElements, typeof config.fields>(config);
```

Both forms type-check today (`registrationForm` and `registrationForm2` in the walkthrough).

**Not recommended:** a default `Fields = FieldsConfig<Payload>`. It makes `new TypedForm<Registration, DomElements>(config)` compile, but with the widened types and no error.

**Alternatives:**
- a. Keep `createTypedForm` (one call, no `satisfies` needed).
- b. Remove it; apps write `satisfies` + `typeof config.fields`.
- c. Keep both.

**Your decision:** (2026-12-21) Keep `createTypedForm`, in the form described in #1.

---

## 9. Remove `dependsOn` from custom rules

**Raised by you** in `docs/usage-walkthrough.ts` (on `confirmPassword`): `validate` already destructures the fields it needs.

**Why it exists:** the form can't see what `validate` destructures without running it. `dependsOn` tells it which custom rules to re-run when another field changes.

**Alternatives:**
- a. Keep `dependsOn` (explicit; also lets the compiler reject a field that depends on itself).
- b. Remove it, and re-run every custom rule after any change. Simple, but each change also calls `toPayload` on every field to build the values the rules receive.
- c. Remove it, and record which values each rule reads: the form passes the dependencies through a proxy that notes every key `validate` reads (like Vue's computed values). Precise and cheap, but more hidden behaviour.

With b or c, the "a field can't depend on itself" check in the walkthrough's Part E goes away.

**Your decision:** (2026-12-21) Remove it and re-run every custom rule after any value change (b). The form caches each control's payload value, so `toPayload` isn't called again for unchanged fields. A rule still can't read its own field from the dependencies, because their type excludes it.

---

## 10. Overnight time ranges (`min > max`)

**Problem:** a rule only received its own parameter, so `min: "20:00"` couldn't see `max: "02:00"` and would reject `"01:15"`. `step` had the same problem, because it counts from `min`.

**Your decision:** (2026-12-21) Every rule receives the field's rules as a third parameter: `isValid(value, context, rules)`. A value outside an overnight range fails both `min` and `max`, as in the browser.

---

## 11. Unreadable input (`badInput`)

**Problem:** when the user types `1e` in a number field the value is `NaN`, so `min`, `max` and `step` could fail as well as `type`.

**Your decision:** (2026-12-21) Only `type` fails. `required` passes, and every other rule is `NotApplicable`, as in the browser.

---

## 12. `focusFirstInvalid()` when an invalid field isn't rendered

**Your decision:** (2026-12-21) It skips to the next invalid field that has an element. The developer must be told when there is none, so it returns `{ focused, skipped }`: `focused` is `undefined` when nothing could be focused, and `skipped` names the invalid fields without an element. `focusField` and `focusElement` return `false` when there is no element.
