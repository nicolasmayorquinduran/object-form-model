import type { PayloadErrorReason } from "../errors.js";
import { ValidationResultEnum, type ItemKey, type ValidationsState } from "../validation/types.js";
import { isArrayControl, type AnyControl } from "./state.js";

/** Every rule that fails in a field: first its own, or the ones of the list, and then the ones of each item. */
export function reasonsOf(field: string, control: AnyControl): readonly PayloadErrorReason[] {
  const items = isArrayControl(control) ? control.items : [];
  return [
    ...failedRules(field, control.validationState),
    ...items.flatMap((item) => failedRules(field, item.control.validationState, item.key)),
  ];
}

function failedRules(
  field: string,
  { errorsState, customErrors }: ValidationsState<string>,
  key?: ItemKey,
): readonly PayloadErrorReason[] {
  const errors = [...Object.entries(errorsState), ...Object.entries(customErrors)];
  return errors.flatMap(([rule, error]) =>
    error?.result === ValidationResultEnum.Invalid
      ? [{ field, ...(key !== undefined && { key }), rule, ...(error.message !== undefined && { message: error.message }) }]
      : [],
  );
}
