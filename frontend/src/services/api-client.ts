import { env } from "@/lib/env";
import { ApiError } from "@/services/api-error";
import { getToken } from "@/services/auth/token-storage";

export interface ApiRequestOptions extends RequestInit {
  /** Key/value pairs appended to the URL as a query string. */
  query?: Record<string, string | number | boolean | undefined>;
}

/** The success envelope every backend endpoint returns: `{ success: true, data }`. */
interface SuccessEnvelope<T> {
  success: true;
  data: T;
}

function buildUrl(path: string, query?: ApiRequestOptions["query"]): string {
  const base = env.apiUrl.endsWith("/") ? env.apiUrl : `${env.apiUrl}/`;
  const url = new URL(path.replace(/^\//, ""), base);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

function isSuccessEnvelope<T>(body: unknown): body is SuccessEnvelope<T> {
  return (
    !!body &&
    typeof body === "object" &&
    (body as { success?: unknown }).success === true &&
    "data" in (body as Record<string, unknown>)
  );
}

/**
 * Thin, typed wrapper around `fetch` for talking to the backend API.
 *
 * It is the single place that knows how to reach the API: it resolves the base
 * URL from the environment, attaches the bearer token when one is stored, unwraps
 * the `{ success, data }` envelope, and converts every failure (non-2xx,
 * `success: false`, or a network error) into a typed {@link ApiError}.
 */
export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { query, headers, ...rest } = options;
  const token = getToken();

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      ...rest,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch (cause) {
    throw ApiError.network(cause);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let body: unknown;
  const text = await response.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = undefined;
    }
  }

  if (!response.ok || !isSuccessEnvelope<T>(body)) {
    throw ApiError.fromResponseBody(response.status, body);
  }

  return body.data;
}

function withJsonBody(body: unknown): string | undefined {
  return body === undefined ? undefined : JSON.stringify(body);
}

/** Convenience verbs over {@link apiFetch}; reused by feature data services. */
export const api = {
  get: <T>(path: string, options?: ApiRequestOptions): Promise<T> =>
    apiFetch<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: ApiRequestOptions): Promise<T> =>
    apiFetch<T>(path, { ...options, method: "POST", body: withJsonBody(body) }),
  patch: <T>(path: string, body?: unknown, options?: ApiRequestOptions): Promise<T> =>
    apiFetch<T>(path, { ...options, method: "PATCH", body: withJsonBody(body) }),
  put: <T>(path: string, body?: unknown, options?: ApiRequestOptions): Promise<T> =>
    apiFetch<T>(path, { ...options, method: "PUT", body: withJsonBody(body) }),
  delete: <T>(path: string, options?: ApiRequestOptions): Promise<T> =>
    apiFetch<T>(path, { ...options, method: "DELETE" }),
};

export { ApiError };
