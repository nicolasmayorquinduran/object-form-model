import type { HTMLValidationAttributes, ValidationStrategyConfig, ValidationResultEnum, ValidationsState } from "./types";
import type { ValidatorInput } from "./ValidatorInput";
import type { ValidationStrategyConstructors } from "./ValidationStrategy";

export interface ValidationsTemplateConfig {
  constructors: {
    [K in keyof HTMLValidationAttributes]?: ValidationStrategyConfig<HTMLValidationAttributes[K]>;
  };
  valueToValidate: ValidatorInput;
}

export abstract class ValidationsTemplate {
  constructor(protected readonly config?: ValidationsTemplateConfig) {}

  protected abstract readonly strategies: ValidationStrategyConstructors;

  get isValid(): ValidationResultEnum {
    throw new Error("Not implemented");
  }

  get validationsState(): ValidationsState {
    throw new Error("Not implemented");
  }
}
