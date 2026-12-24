import { ElementKind, type TimeKind } from "../element/types.js";

/** A date or time as a number in its kind's unit: days, seconds, seconds, months or weeks since the browser's step base. */
export interface ParsedTime {
  readonly kind: TimeKind;
  readonly amount: number;
}

const DAY = 86_400_000;

const datePattern = /^(\d{4,})-(\d{2})-(\d{2})$/;
const timePattern = /^(\d{2}):(\d{2})(?::(\d{2}(?:\.\d{1,3})?))?$/;
const monthPattern = /^(\d{4,})-(\d{2})$/;
const weekPattern = /^(\d{4,})-W(\d{2})$/;

/** Reads a text in one of the formats of the time inputs. `undefined` when it isn't a real date or time. */
export function parseTime(text: string): ParsedTime | undefined {
  const [first = "", second, ...rest] = text.split("T");
  if (second !== undefined) {
    const days = parseDate(first);
    const seconds = parseClock(second);
    if (days === undefined || seconds === undefined || rest.length > 0) return undefined;
    return { kind: ElementKind.DatetimeLocal, amount: days * 86_400 + seconds };
  }
  return (
    parsed(ElementKind.Date, parseDate(text)) ??
    parsed(ElementKind.Time, parseClock(text)) ??
    parsed(ElementKind.Month, parseMonth(text)) ??
    parsed(ElementKind.Week, parseWeek(text))
  );
}

function parsed(kind: TimeKind, amount: number | undefined): ParsedTime | undefined {
  return amount === undefined ? undefined : { kind, amount };
}

/** Days since 1970-01-01. `month` counts from 1. */
function daysOf(year: number, month: number, day: number): number {
  // `Date.UTC` reads the years 0 to 99 as 1900 to 1999.
  return new Date(0).setUTCFullYear(year, month - 1, day) / DAY;
}

function parseDate(text: string): number | undefined {
  const match = datePattern.exec(text);
  if (match === null) return undefined;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (year < 1 || month < 1 || month > 12 || day < 1) return undefined;
  const days = daysOf(year, month, day);
  // A day that the month doesn't have goes on to the next month.
  return new Date(days * DAY).getUTCMonth() === month - 1 ? days : undefined;
}

/** Seconds since midnight. */
function parseClock(text: string): number | undefined {
  const match = timePattern.exec(text);
  if (match === null) return undefined;
  const [hours, minutes, seconds] = [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
  return hours <= 23 && minutes <= 59 && seconds < 60 ? hours * 3600 + minutes * 60 + seconds : undefined;
}

/** Months since 1970-01. */
function parseMonth(text: string): number | undefined {
  const match = monthPattern.exec(text);
  if (match === null) return undefined;
  const [year, month] = [Number(match[1]), Number(match[2])];
  return year >= 1 && month >= 1 && month <= 12 ? (year - 1970) * 12 + month - 1 : undefined;
}

/** Weeks since 1970-W01. */
function parseWeek(text: string): number | undefined {
  const match = weekPattern.exec(text);
  if (match === null) return undefined;
  const [year, week] = [Number(match[1]), Number(match[2])];
  if (year < 1 || week < 1) return undefined;
  const weeks = firstMonday(year) + (week - 1) * 7;
  return weeks < firstMonday(year + 1) ? (weeks - firstMonday(1970)) / 7 : undefined;
}

/** The Monday of a year's first week, which is the one with January 4, in days since 1970-01-01. */
function firstMonday(year: number): number {
  const january4 = daysOf(year, 1, 4);
  const daysSinceMonday = (new Date(january4 * DAY).getUTCDay() + 6) % 7;
  return january4 - daysSinceMonday;
}
