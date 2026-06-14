import type { Tag } from "@/features/tags/types";
import { api } from "@/services/api-client";

/**
 * GET /api/tags/search?q=… — up to 10 tags matching the query, ordered by
 * popularity. The backend requires `q` to be at least 2 characters, so callers
 * should only search once the input is long enough.
 */
export function searchTags(q: string): Promise<Tag[]> {
  return api.get<Tag[]>("/tags/search", { query: { q } });
}
