export type DataErrorCode = "validation" | "not_found" | "cancelled" | "simulated_failure";
export type Operation = "feed" | "like" | "save";

export class DataError extends Error {
  readonly name = "DataError";

  constructor(
    readonly code: DataErrorCode,
    message: string,
    readonly operation?: Operation,
    readonly contentId?: string,
  ) {
    super(message);
  }
}

export function isDataError(error: unknown): error is DataError {
  return error instanceof DataError;
}

export function invalid(message: string): never {
  throw new DataError("validation", message);
}
