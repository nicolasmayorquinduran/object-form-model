import { InvalidStepError } from "../errors.js";

/** Throws `InvalidStepError` unless the step is a finite number greater than 0. */
export function checkStep(step: number): void {
  if (!Number.isFinite(step) || step <= 0) throw new InvalidStepError(step);
}

/** Whether `distance` is a whole number of steps, within a tolerance for the imprecision of decimals. */
export function isAligned(distance: number, step: number): boolean {
  const steps = distance / step;
  return Math.abs(steps - Math.round(steps)) <= 1e-9;
}
