import type { HTMLValidationAttributes, ValidationStrategyConfig, ValidationsState } from "./types";
import type { ValidatorInput } from "./ValidatorInput";
import type { ValidationStrategyConstructors } from "./ValidationStrategy";

/** Static rule configuration. Holds no value: the value is passed to `validate` on each evaluation. */
export interface ValidationsTemplateConfig {
  rules: {
    [K in keyof HTMLValidationAttributes]?: ValidationStrategyConfig<HTMLValidationAttributes[K]>;
  };
}

export abstract class ValidationsTemplate {
  constructor(protected readonly config: ValidationsTemplateConfig = { rules: {} }) {}

  protected abstract readonly strategies: ValidationStrategyConstructors;

  /** Evaluates every configured rule against `input`. Pure: same input, same result. */
  validate(_input: ValidatorInput): ValidationsState {
    throw new Error("Not implemented");
  }
}
