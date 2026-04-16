// Contains small shared helpers for consistent warning and error wrapping.
export function toErrorWithPrefix(prefix: string, error: unknown): Error {
  if (error instanceof Error) {
    return new Error(`${prefix} ${error.message}`);
  }

  return new Error(prefix);
}

export function warnWithError(message: string, error: unknown): void {
  console.warn(message, error);
}
