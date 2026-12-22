import { BuiltInValidationStrategy, ValidationStrategy, type StrategiesFor } from "../ValidationStrategy";
import { ValidationsTemplate } from "../ValidationsTemplate";
import type { ItemKey, MessageRule, RuleConfig, ValidationContext } from "../types";

/**
 * What this set validates: the selected options of a multiple select, or the items of an array field
 * that are neither empty nor disabled. It is a map so that no key is repeated. The values are `unknown`
 * because they depend on the array's kind, and no rule reads them yet: each item's own control validates its value.
 */
export type MultipleOptionValue = ReadonlyMap<ItemKey, unknown>;

/** Rules for a multiple select and for the list of an array field. `minLength`/`maxLength` count its entries. */
export interface MultipleOptionRules {
  readonly required?: RuleConfig<boolean>;
  readonly minLength?: RuleConfig<number>;
  readonly maxLength?: RuleConfig<number>;
  readonly type?: MessageRule;
}

export class MultipleOptionRequired extends ValidationStrategy<boolean, MultipleOptionValue> {
  readonly errorType = "valueMissing" as const;
  isValid(value: MultipleOptionValue): boolean {
    return !this.parameter || value.size > 0;
  }
}

export class MultipleOptionMinLength extends ValidationStrategy<number, MultipleOptionValue> {
  readonly errorType = "tooShort" as const;
  isValid(value: MultipleOptionValue): boolean {
    return value.size >= this.parameter;
  }
}

export class MultipleOptionMaxLength extends ValidationStrategy<number, MultipleOptionValue> {
  readonly errorType = "tooLong" as const;
  isValid(value: MultipleOptionValue): boolean {
    return value.size <= this.parameter;
  }
}

/** Built in: every key is in the context's `available`. */
export class MultipleOptionType extends BuiltInValidationStrategy<MultipleOptionValue> {
  readonly errorType = "typeMismatch" as const;
  isValid(value: MultipleOptionValue, { available = [] }: ValidationContext): boolean {
    return [...value.keys()].every((key) => available.includes(key));
  }
}

export class MultipleOptionValidations extends ValidationsTemplate<MultipleOptionRules, MultipleOptionValue> {
  protected readonly strategies: StrategiesFor<MultipleOptionRules, MultipleOptionValue> = {
    required: MultipleOptionRequired,
    minLength: MultipleOptionMinLength,
    maxLength: MultipleOptionMaxLength,
    type: MultipleOptionType,
  };

  /** Empty when nothing is selected. */
  protected isEmpty(value: MultipleOptionValue): boolean {
    return value.size === 0;
  }
}
