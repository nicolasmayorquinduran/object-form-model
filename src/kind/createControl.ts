import { ElementAdapter } from "../element/adapter.js";
import type { ElementSnapshot } from "../element/snapshots.js";
import { ElementKind } from "../element/types.js";
import type { FormControl } from "../control/FormControl.js";
import type { ControlInit } from "../control/types.js";
import { kindRegistry, type KindDefinition } from "./registry.js";
import type { HeldFor, RulesFor } from "./types.js";

/** The control of a field, or of an item, that no element has been given for yet. */
export function createControl<Kind extends ElementKind>(rules: RulesFor<Kind>, init: ControlInit<Kind>): FormControl<Kind> {
  // The cast is needed because `Kind` is generic here: TypeScript can't look it up in the registry.
  const { control: Control } = kindRegistry[init.kind] as unknown as KindDefinition<Kind>;
  return new Control(emptyHeld(init.kind) as HeldFor<Kind>, rules, init);
}

/** What a control holds before it gets its first element. */
function emptyHeld(kind: ElementKind): unknown {
  return kind === ElementKind.RadioGroup ? [] : new ElementAdapter(emptySnapshot(kind));
}

function emptySnapshot(kind: ElementKind): ElementSnapshot {
  switch (kindRegistry[kind].tag) {
    case "textarea":
      return { disabled: false, value: "" };
    case "select":
      return { disabled: false, multiple: kind === ElementKind.SelectMultiple, options: [] };
    case "input":
      return {
        disabled: false,
        type: kind.slice(kind.indexOf(":") + 1),
        // What a checkbox without a `value` attribute has. For the other inputs, "" is empty.
        value: kind === ElementKind.Checkbox ? "on" : "",
        badInput: false,
        checked: false,
        files: [],
      };
  }
}
