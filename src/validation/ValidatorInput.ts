export interface OptionsValue {
  selected: string[];
  available: string[];
}

export interface ValidatorInput {
  valueAsText: string;
  valueAsNumber: number;
  valueAsDate: Date | null;
  checked: boolean;
  files: File[];
  valueAsArray: OptionsValue;
}
