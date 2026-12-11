export enum ValidationResultEnum {
  Valid = "Valid",
  Invalid = "Invalid",
  NotApplicable = "NotApplicable",
  Undefined = "Undefined",
}

export type ValidationType = keyof ValidityState;

export type RangeLimit = number | string;

export interface HTMLValidationAttributes {
  required: boolean;
  minLength: number;
  maxLength: number;
  min: RangeLimit;
  max: RangeLimit;
  step: number | string;
  pattern: string;
}

export interface ValidationStrategyConfig<ValidationParameter> {
  readonly validationParameter: ValidationParameter;
  readonly errorMessage?: string;
}

export interface ErrorState {
  type?: ValidationType;
  message?: string;
  isValid: ValidationResultEnum;
}

export interface ValidationsState {
  isValid: ValidationResultEnum;
  errorsState: Partial<Record<keyof HTMLValidationAttributes, ErrorState>>;
}
