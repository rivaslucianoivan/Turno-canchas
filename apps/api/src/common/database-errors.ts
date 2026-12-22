import { QueryFailedError } from 'typeorm';

/** Indica si la base rechazó una operación por la restricción con ese nombre. */
export function violatesConstraint(error: unknown, constraint: string): boolean {
  if (!(error instanceof QueryFailedError)) return false;
  const driverError = error.driverError as { constraint?: string };
  return driverError.constraint === constraint;
}
