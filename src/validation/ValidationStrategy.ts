import type { HTMLValidationAttributes, ValidationType, ValidationStrategyConfig } from "./types";
import type { ValidatorInput } from "./ValidatorInput";

export interface ValidationStrategyI<ValidationParameter> {
  readonly errorType: ValidationType;
  getValidationParameter(): ValidationParameter;
  getErrorMessage(): string | undefined;
  isValid(input: ValidatorInput): boolean;
}

export abstract class ValidationStrategy<ValidationParameter>
  implements ValidationStrategyI<ValidationParameter>
{
  abstract readonly errorType: ValidationType;

  constructor(protected readonly config: ValidationStrategyConfig<ValidationParameter>) {}

  getValidationParameter(): ValidationParameter {
    throw new Error("Not implemented");
  }

  getErrorMessage(): string | undefined {
    throw new Error("Not implemented");
  }

  abstract isValid(input: ValidatorInput): boolean;
}

export type ValidationStrategyConstructor<ValidationParameter> = new (
  config: ValidationStrategyConfig<ValidationParameter>,
) => ValidationStrategy<ValidationParameter>;

export type ValidationStrategyConstructors = {
  [K in keyof HTMLValidationAttributes]?: ValidationStrategyConstructor<
    HTMLValidationAttributes[K]
  >;
};
