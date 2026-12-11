/** Kind of a bound element: "select", "textarea", or "input:" plus its type attribute (e.g. "input:checkbox"). */
export type ElementKind = "select" | "textarea" | `input:${string}`;

export interface SelectOption {
  readonly value?: string;
  readonly label?: string;
  readonly disabled?: boolean;
}
