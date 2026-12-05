import { QueryFailedError } from 'typeorm';

export const PgErrorCode = {
  UNIQUE_VIOLATION: '23505',
  FOREIGN_KEY_VIOLATION: '23503',
} as const;

export const isPgError = (
  error: unknown,
  code: (typeof PgErrorCode)[keyof typeof PgErrorCode],
): boolean =>
  error instanceof QueryFailedError &&
  (error.driverError as { code?: string }).code === code;
