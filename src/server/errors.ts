/**
 * Errors a service throws when a request cannot be served.
 *
 * Services never know whether they are called from a server action or an API route:
 * they throw a ServerError, the action lets it surface as-is (its message is the one
 * the UI already expects), and the API route turns it into a status code with `httpStatusOf`.
 */
export const SERVER_ERROR_CODES = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  BAD_REQUEST: "BAD_REQUEST",
} as const;

export type ServerErrorCode = (typeof SERVER_ERROR_CODES)[keyof typeof SERVER_ERROR_CODES];

const HTTP_STATUS: Record<ServerErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  BAD_REQUEST: 400,
};

export class ServerError extends Error {
  readonly code: ServerErrorCode;

  constructor(code: ServerErrorCode, message: string) {
    super(message);
    this.name = "ServerError";
    this.code = code;
  }
}

export function isServerError(error: unknown): error is ServerError {
  return error instanceof ServerError;
}

export function httpStatusOf(error: ServerError): number {
  return HTTP_STATUS[error.code];
}
