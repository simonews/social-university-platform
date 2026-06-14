"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Lock, MapPin, Users } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TagPill } from "@/components/common/tag-pill";
import { formatDateTime } from "@/lib/date-format";
import type { EventListItem } from "@/features/events/types";

export function EventCard({ event }: { event: EventListItem }) {
  return (
    <motion.div whileHover={{ y: -2 }} transition={{ type: "spring", stiffness: 300, damping: 25 }}>
      <Link href={`/events/${event.id}`} className="block focus-visible:outline-none">
        <Card className="transition-colors hover:border-primary/40">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              {event.visibility === "PRIVATE" ? (
                <TagPill variant="muted" className="gap-1">
                  <Lock className="size-3" /> Private
                </TagPill>
              ) : (
                <span />
              )}
              <span className="text-xs text-muted-foreground">{formatDateTime(event.startTime)}</span>
            </div>
            <CardTitle>{event.title}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" />
                {event.locationName}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4" />
                {event.participantsCount} going
                {event.availableSpots !== null ? ` · ${event.availableSpots} spots left` : ""}
              </span>
            </div>

            <p className="text-xs text-muted-foreground">by {event.creator.displayName}</p>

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
    </motion.div>
  );
}
