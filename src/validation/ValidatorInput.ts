export interface OptionsValue {
  /** Values currently selected or checked. */
  readonly selected: readonly string[];
  /** Values of every enabled option. */
  readonly available: readonly string[];
}

/**
 * Normalized, read-only view of a field's value that validators and `toPayload` read.
 * Built by the control of each kind from its adapter snapshot, never from a live element,
 * so a value read from the element and one set with `setValue` validate the same way.
 */
export interface ValidatorInput {
  readonly valueAsText: string;
  /**
   * Numeric form of the value, normalized by the control. For time kinds it uses the same
   * unit as the normalized rule limits: milliseconds, or a count of months for `month`.
   */
  readonly valueAsNumber: number;
  readonly valueAsDate: Date | null;
  /** The user typed something the element cannot parse (for example "1e" in a number input). It counts as a value, not as empty. */
  readonly badInput: boolean;
  readonly checked: boolean;
  readonly files: readonly File[];
  readonly valueAsArray: OptionsValue;
}
