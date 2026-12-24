import { ValidationStrategy, type StrategiesFor } from "../ValidationStrategy.js";
import { ValidationsTemplate } from "../ValidationsTemplate.js";
import { InvalidAcceptError } from "../../errors.js";
import { compilePattern } from "../pattern.js";
import type { RuleConfig } from "../types.js";

export interface FileRules {
  readonly required?: RuleConfig<boolean>;
  /**
   * Same syntax as the HTML `accept` attribute ("image/*,.pdf"). The browser only filters the
   * file picker with it; this library validates it.
   */
  readonly accept?: RuleConfig<string>;
  /** Every file name must match. */
  readonly pattern?: RuleConfig<string>;
}

const hasName = (file: File): boolean => file.name !== "";

const token = "[a-z0-9!#$&^_.+-]+";
const extensionItem = /^\.[^\s,/*]+$/;
const mimeItem = new RegExp(`^${token}/(?:${token}|\\*)$`);

/** The items of an `accept` list, in lower case. Throws `InvalidAcceptError` when one of them is wrong. */
function parseAccept(accept: string): readonly string[] {
  const items = accept.split(",").map((item) => item.trim().toLowerCase());
  if (!items.every((item) => extensionItem.test(item) || mimeItem.test(item))) throw new InvalidAcceptError(accept);
  return items;
}

function matchesItem(file: File, item: string): boolean {
  if (item.startsWith(".")) return file.name.toLowerCase().endsWith(item);
  const type = file.type.toLowerCase();
  return item.endsWith("/*") ? type.startsWith(item.slice(0, -1)) : type === item;
}

export class FileRequired extends ValidationStrategy<boolean, readonly File[]> {
  readonly errorType = "valueMissing" as const;
  isValid(value: readonly File[]): boolean {
    return !this.parameter || value.some(hasName);
  }
}

/** Every file's MIME type or extension matches the `accept` list. */
export class FileAccept extends ValidationStrategy<string, readonly File[]> {
  readonly errorType = "typeMismatch" as const;
  private readonly items = parseAccept(this.parameter);

  isValid(value: readonly File[]): boolean {
    return value.every((file) => this.items.some((item) => matchesItem(file, item)));
  }
}

export class FilePattern extends ValidationStrategy<string, readonly File[]> {
  readonly errorType = "patternMismatch" as const;
  private readonly pattern = compilePattern(this.parameter);

  isValid(value: readonly File[]): boolean {
    return value.every((file) => this.pattern.test(file.name));
  }
}

export class FileValidations extends ValidationsTemplate<FileRules, readonly File[]> {
  protected readonly strategies: StrategiesFor<FileRules, readonly File[]> = {
    required: FileRequired,
    accept: FileAccept,
    pattern: FilePattern,
  };

  /** Empty when there are no files, or none of the files has a name. */
  protected isEmpty(value: readonly File[]): boolean {
    return !value.some(hasName);
  }
}
