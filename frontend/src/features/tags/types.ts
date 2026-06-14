import type { TagCategory } from "@/features/events/types";

/** A tag as returned by the backend tags endpoints (search / list). */
export interface Tag {
  id: string;
  name: string;
  normalizedName: string;
  category: TagCategory | null;
  usageCount: number;
  createdAt: string;
}
