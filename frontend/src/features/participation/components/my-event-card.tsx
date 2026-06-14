"use client";

import Link from "next/link";
import { Lock, MapPin } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TagPill } from "@/components/common/tag-pill";
import { formatDateTime } from "@/lib/date-format";
import type { EventStatus } from "@/features/events/types";
import type { MyParticipation } from "@/features/participation/types";

import { ParticipationStatusBadge } from "./participation-status-badge";

const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

export function MyEventCard({ participation }: { participation: MyParticipation }) {
  const { event } = participation;

  return (
    <Link href={`/events/${event.id}`} className="block focus-visible:outline-none">
      <Card className="transition-colors hover:border-primary/40">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <ParticipationStatusBadge status={participation.status} />
            {event.visibility === "PRIVATE" ? (
              <TagPill variant="muted" className="gap-1">
                <Lock className="size-3" /> Private
              </TagPill>
            ) : null}
            {event.status !== "ACTIVE" ? (
              <TagPill variant="muted">{EVENT_STATUS_LABELS[event.status]}</TagPill>
            ) : null}
            <span className="ml-auto text-xs text-muted-foreground">
              {formatDateTime(event.startTime)}
            </span>
          </div>
          <CardTitle>{event.title}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4" />
              {event.locationName}
            </span>
            <span>by {event.creator.displayName}</span>
          </div>

          {event.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {event.tags.map((tag) => (
                <TagPill key={tag.id} variant="muted">
                  #{tag.name}
                </TagPill>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </Link>
  );
}
