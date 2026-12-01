export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

// Postgres error codes
export const PG_UNIQUE_VIOLATION = "23505";
export const PG_FOREIGN_KEY_VIOLATION = "23503";

export const getPgErrorCode = (err: unknown): string | undefined => {
  if (
    err instanceof Error &&
    err.cause &&
    typeof err.cause === "object" &&
    "code" in err.cause
  ) {
    return String(err.cause.code);
  }

  return undefined;
};
