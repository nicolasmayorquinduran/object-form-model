import { ValidationResultEnum, type ErrorState } from "../validation/types.js";

interface NamedRule<Data> {
  readonly name: string;
  validate(data: Data): ValidationResultEnum;
  readonly message?: string;
}

/** The result of each custom rule, by its name. They don't run when the field is disabled. */
export function validateCustomRules<Data>(
  rules: readonly NamedRule<Data>[] = [],
  data: Data,
  disabled: boolean,
): Record<string, ErrorState> {
  return Object.fromEntries(
    rules.map((rule) => {
      const result = disabled ? ValidationResultEnum.NotApplicable : rule.validate(data);
      return [rule.name, { type: "customError", result, message: rule.message } as const];
    }),
  );
}

/** The rules with `rule` added at the end, or in the place of the one with the same name. */
export function withCustomRule<Rule extends { readonly name: string }>(rules: readonly Rule[] = [], rule: Rule): readonly Rule[] {
  const exists = rules.some(({ name }) => name === rule.name);
  return exists ? rules.map((current) => (current.name === rule.name ? rule : current)) : [...rules, rule];
}
