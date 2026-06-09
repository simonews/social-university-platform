import { env } from "@/lib/env";

export interface ApiRequestOptions extends RequestInit {
  /** Key/value pairs appended to the URL as a query string. */
  query?: Record<string, string | number | boolean | undefined>;
}

/** Thrown when the backend responds with a non-2xx status. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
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

/**
 * Thin, typed wrapper around `fetch` for talking to the backend API.
 *
 * Feature-specific data services will build on top of this in later phases;
 * it is intentionally the only place that knows how to reach the API.
 */
export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { query, headers, ...rest } = options;

  const response = await fetch(buildUrl(path, query), {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, `Request failed with status ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
