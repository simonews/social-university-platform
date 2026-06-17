import type {
  ReliabilityHistoryQuery,
  ReliabilityHistoryResponse,
  ReliabilitySummary,
} from "@/features/reliability/types";
import { api } from "@/services/api-client";

/** GET /api/users/me/reliability — the current user's reliability summary. */
export function getMyReliability(): Promise<ReliabilitySummary> {
  return api.get<ReliabilitySummary>("/users/me/reliability");
}

/** GET /api/users/:id/reliability — a user's public reliability summary. */
export function getUserReliability(userId: string): Promise<ReliabilitySummary> {
  return api.get<ReliabilitySummary>(`/users/${userId}/reliability`);
}

/** GET /api/users/me/reliability/history — the current user's reliability history. */
export function getMyReliabilityHistory(
  query: ReliabilityHistoryQuery = {},
): Promise<ReliabilityHistoryResponse> {
  return api.get<ReliabilityHistoryResponse>("/users/me/reliability/history", {
    query: { page: query.page, limit: query.limit, action: query.action },
  });
}
