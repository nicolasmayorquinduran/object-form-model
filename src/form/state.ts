import type { ElementKind, ItemKind } from "../element/types.js";
import type { ElementsByTag } from "../element/adapter.js";
import { FormArrayControl } from "../control/FormArrayControl.js";
import { deepEqual } from "../equality.js";
import { SubscriptionLoopError } from "../errors.js";
import { createControl } from "../kind/createControl.js";
import type { ValidationsState } from "../validation/types.js";
import type { ControlInit } from "../control/types.js";
import type { FieldShapes, TypedFormConfig } from "./types.js";

/**
 * A control as the form uses it inside, whatever its kind: each field's types are only known outside, in
 * `ControlsOf`. `key` is ignored by the controls that are not a list.
 */
export interface AnyControl {
  readonly controlValue: unknown;
  readonly data: unknown;
  readonly validationState: ValidationsState<string>;
  readonly hasChanged: boolean;
  readonly isTouched: boolean;
  setControlValue(value: unknown): AnyControl;
  patchControlValue(value: unknown): AnyControl;
  setInitialControlValue(value: unknown): AnyControl;
  reset(): AnyControl;
  markFocused(key?: unknown): AnyControl;
  markBlurred(key?: unknown): AnyControl;
  markTouched(key?: unknown): AnyControl;
  /** The adapter, or the item's key and the adapter in a list. */
  update(...target: readonly unknown[]): AnyControl;
  /** The adapter, or the item's key in a list. */
  removeElement(target?: unknown): AnyControl;
}

export type AnyArrayControl = FormArrayControl<ItemKind>;

export function isArrayControl(control: unknown): control is AnyArrayControl {
  return control instanceof FormArrayControl;
}

type Controls = Readonly<Record<string, AnyControl>>;

/** One call to `on`: how the field `self` reacts to another one. */
interface Reaction {
  readonly self: string;
  readonly field: string;
  select(control: AnyControl): unknown;
  react(selected: unknown, own: AnyControl): AnyControl;
}

/** Everything that changes between copies of a form, and the subscriptions that they share. */
export interface FormState {
  readonly controls: Controls;
  readonly reactions: readonly Reaction[];
  /** What each reaction received the last time. Empty before they run for the first time. */
  readonly selected: readonly unknown[];
}

/** The state of a new form: a control without element for each field, once the subscriptions have run. */
export function createState<Payload, Elements extends ElementsByTag, Shapes extends FieldShapes<Payload>>(
  config: TypedFormConfig<Payload, Elements, Shapes>,
): FormState {
  const fields = Object.entries(config.fields as Readonly<Record<string, AnyFieldConfig>>);
  const controls = Object.fromEntries(fields.map(([name, field]) => [name, createFieldControl(name, field)]));
  const state = settle({ controls, reactions: collectReactions(config.subscriptions), selected: [] });
  return { ...state, controls: withInitialValues(controls, state.controls) };
}

interface AnyFieldConfig {
  readonly kind: ElementKind;
  readonly array?: boolean;
  readonly rules?: object;
  readonly arrayRules?: object;
  readonly customRules?: readonly never[];
}

function createFieldControl(name: string, field: AnyFieldConfig): AnyControl {
  const { kind, array = false, rules = {}, arrayRules = {}, customRules } = field;
  const control = array
    ? new FormArrayControl([], { kind: kind as ItemKind, name, rules, arrayRules, customRules })
    : createControl(rules, { kind, name, customRules } as ControlInit<ElementKind>);
  return control as unknown as AnyControl;
}

type AnySubscription = (context: {
  on(field: string, target: string | Reaction["select"], react: Reaction["react"]): void;
}) => void;

/** Calls the functions of `subscriptions`, once for all the copies of the form. */
function collectReactions(subscriptions: object = {}): readonly Reaction[] {
  const reactions: Reaction[] = [];
  for (const [self, subscribe] of Object.entries(subscriptions) as [string, AnySubscription | undefined][]) {
    subscribe?.({
      on: (field, target, react) => {
        const select =
          typeof target === "function" ? target : (control: AnyControl) => control[target as keyof AnyControl] as unknown;
        reactions.push({ self, field, select, react });
      },
    });
  }
  return reactions;
}

/** A value that a subscription set while the form was created is the initial value too. */
function withInitialValues(empty: Controls, controls: Controls): Controls {
  return Object.fromEntries(
    Object.entries(controls).map(([name, control]) => {
      const isSet = !deepEqual(control.controlValue, empty[name]?.controlValue);
      return [name, isSet ? control.setInitialControlValue(control.controlValue) : control];
    }),
  );
}

/** Reactions that depend on each other settle in a few rounds. More than these are an endless loop. */
const MAX_ROUNDS = 100;

/**
 * Runs the reactions whose selected content has changed, until nothing else changes. Throws `SubscriptionLoopError`
 * when they never settle.
 */
export function settle({ controls, reactions, selected }: FormState): FormState {
  let current = controls;
  const seen = [...selected];

  /** Runs each reaction at most once. Returns the fields that reacted. */
  const runRound = (): readonly string[] => {
    const reacted: string[] = [];
    reactions.forEach(({ self, field, select, react }, i) => {
      const next = select(current[field] as AnyControl);
      if (i < seen.length && deepEqual(next, seen[i])) return;
      seen[i] = next;
      reacted.push(self);
      const own = current[self] as AnyControl;
      const changed = react(next, own);
      if (changed !== own) current = { ...current, [self]: changed };
    });
    return reacted;
  };

  for (let round = 0; round < MAX_ROUNDS + reactions.length; round++) {
    if (runRound().length === 0) return { controls: current, reactions, selected: seen };
  }
  // The ones that started the loop have settled by now: whoever still reacts is part of it.
  const looping = new Set(reactions.flatMap(() => runRound()));
  throw new SubscriptionLoopError(Object.keys(controls).filter((name) => looping.has(name)));
}
