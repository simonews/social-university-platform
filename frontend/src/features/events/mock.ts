import type { EventSummary } from "./types";

/** Placeholder events rendered across the app until the API is connected. */
export const MOCK_EVENTS: EventSummary[] = [
  {
    id: "evt-001",
    title: "Algorithms Study Jam",
    category: "study",
    location: "Central Library · Room 204",
    startsAt: "2026-06-12T17:00:00.000Z",
    attendees: 8,
    capacity: 12,
    tags: ["computer-science", "exam-prep", "algorithms"],
    host: "Giulia R.",
    description:
      "Weekly group session working through past exam problems on graphs and dynamic programming. Bring your laptop and questions.",
  },
  {
    id: "evt-002",
    title: "Sunset 5K Run",
    category: "sports",
    location: "North Campus Track",
    startsAt: "2026-06-13T18:30:00.000Z",
    attendees: 23,
    capacity: 40,
    tags: ["running", "outdoors", "beginner-friendly"],
    host: "Athletics Club",
    description:
      "An easy-paced group run open to all levels. We finish at the river for a casual hangout afterwards.",
  },
  {
    id: "evt-003",
    title: "Indie Game Night",
    category: "social",
    location: "Student Union · Lounge B",
    startsAt: "2026-06-14T20:00:00.000Z",
    attendees: 15,
    capacity: 30,
    tags: ["games", "music", "meet-people"],
    host: "Marco P.",
    description:
      "Local multiplayer, board games and good company. Snacks provided, bring a friend or come solo.",
  },
  {
    id: "evt-004",
    title: "Open Source Contributors Meetup",
    category: "community",
    location: "Engineering Hub · Atrium",
    startsAt: "2026-06-16T16:00:00.000Z",
    attendees: 11,
    capacity: 25,
    tags: ["open-source", "git", "networking"],
    host: "Dev Society",
    description:
      "Pair up on first issues, demo what you are building, and meet other students who ship code.",
  },
];

export function getMockEventById(id: string): EventSummary | undefined {
  return MOCK_EVENTS.find((event) => event.id === id);
}

export const CATEGORY_LABELS: Record<EventSummary["category"], string> = {
  social: "Social",
  study: "Study group",
  sports: "Sports",
  community: "Community",
};
