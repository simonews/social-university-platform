/**
 * Typed error thrown by the API client.
 *
 * Carries the HTTP status, a user-friendly message, the optional backend
 * `error` label, and (for validation failures) the full list of messages.
 * `isNetworkError` is set when the request never reached the server.
 */
export interface ApiErrorOptions {
  code?: string;
  details?: string[];
  isNetworkError?: boolean;
  cause?: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: string[];
  readonly isNetworkError: boolean;

  constructor(status: number, message: string, options: ApiErrorOptions = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = options.code;
    this.details = options.details;
    this.isNetworkError = options.isNetworkError ?? false;
    if (options.cause !== undefined) {
      (this as { cause?: unknown }).cause = options.cause;
    }
  }

  /** True for 401 responses — an expired/invalid token or wrong credentials. */
  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  /** The request could not reach the backend (offline, CORS, server down). */
  static network(cause?: unknown): ApiError {
    return new ApiError(
      0,
      "Can't reach the server. Check your connection and that the backend is running.",
      { isNetworkError: true, cause },
    );
  }

  /** Build an ApiError from the backend's `{ success: false, ... }` envelope. */
  static fromResponseBody(status: number, body: unknown): ApiError {
    const parsed = parseErrorBody(body);
    return new ApiError(
      parsed.status ?? status,
      parsed.message ?? `Request failed with status ${status}`,
      { code: parsed.error, details: parsed.details },
    );
  }
}

interface ParsedErrorBody {
  status?: number;
  message?: string;
  error?: string;
  details?: string[];
}

function parseErrorBody(body: unknown): ParsedErrorBody {
  if (!body || typeof body !== "object") {
    return {};
  }
  const record = body as Record<string, unknown>;
  const status = typeof record.statusCode === "number" ? record.statusCode : undefined;
  const error = typeof record.error === "string" ? record.error : undefined;

  let message: string | undefined;
  let details: string[] | undefined;
  const raw = record.message;
  if (typeof raw === "string") {
    message = raw;
  } else if (Array.isArray(raw)) {
    details = raw.filter((item): item is string => typeof item === "string");
    message = details.join(". ");
  }

  return { status, message, error, details };
}
