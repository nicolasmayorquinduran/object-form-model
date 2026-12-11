import type { formControlI } from "../control/types";
import type {
  TypedFormConfig,
  TypedFormI,
  PartialPayload,
  PatchValues,
  SetValues,
} from "./types";

export class TypedForm<Payload> implements TypedFormI<Payload> {
  constructor(private readonly config: TypedFormConfig<Payload>) {}

  get isValid(): boolean {
    throw new Error("Not implemented");
  }

  get isTouched(): boolean {
    throw new Error("Not implemented");
  }

  get hasChanged(): boolean {
    throw new Error("Not implemented");
  }

  get fields(): { [K in keyof Payload]: formControlI<Payload, K, unknown> } {
    throw new Error("Not implemented");
  }

  get payload(): Payload | undefined {
    throw new Error("Not implemented");
  }

  get partialPayload(): PartialPayload<Payload> {
    throw new Error("Not implemented");
  }

  updateField(_field: keyof Payload, _element: unknown): TypedForm<Payload> {
    throw new Error("Not implemented");
  }

  focus(_field: keyof Payload): TypedForm<Payload> {
    throw new Error("Not implemented");
  }

  blur(_field: keyof Payload): TypedForm<Payload> {
    throw new Error("Not implemented");
  }

  click(_field: keyof Payload): TypedForm<Payload> {
    throw new Error("Not implemented");
  }

  patchValue(_values: PatchValues<Payload>): TypedForm<Payload> {
    throw new Error("Not implemented");
  }

  setValue(_values: SetValues<Payload>): TypedForm<Payload> {
    throw new Error("Not implemented");
  }

  reset(): TypedForm<Payload> {
    throw new Error("Not implemented");
  }
}
