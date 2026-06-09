"use client";

import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Modal } from "@/components/common/modal";
import { TagPill } from "@/components/common/tag-pill";
import { PageContainer } from "@/components/layout/page-container";
import { useDisclosure } from "@/hooks/use-disclosure";
import { formatEventDate } from "@/features/events/utils";
import type { EventSummary } from "@/features/events/types";

export function EventDetail({ event }: { event: EventSummary }) {
  const join = useDisclosure();
  const spotsLeft = event.capacity - event.attendees;

  return (
    <PageContainer className="flex flex-col gap-6">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back
      </Link>

      <header className="flex flex-col gap-3">
        <TagPill variant="primary" className="w-fit capitalize">
          {event.category}
        </TagPill>
        <h1 className="text-2xl font-semibold tracking-tight">{event.title}</h1>
        <p className="text-sm text-muted-foreground">Hosted by {event.host}</p>
      </header>

      <Card>
        <CardContent className="flex flex-col gap-3 p-5 text-sm">
          <span className="inline-flex items-center gap-2">
            <CalendarDays className="size-4 text-muted-foreground" />
            {formatEventDate(event.startsAt)}
          </span>
          <span className="inline-flex items-center gap-2">
            <MapPin className="size-4 text-muted-foreground" />
            {event.location}
          </span>
          <span className="inline-flex items-center gap-2">
            <Users className="size-4 text-muted-foreground" />
            {event.attendees} going · {event.capacity} capacity
          </span>
        </CardContent>
      </Card>

      <p className="text-sm leading-relaxed text-muted-foreground">{event.description}</p>

      <div className="flex flex-wrap gap-1.5">
        {event.tags.map((tag) => (
          <TagPill key={tag} variant="muted">
            #{tag}
          </TagPill>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={join.open} disabled={spotsLeft <= 0}>
          {spotsLeft > 0 ? "Join event" : "Event full"}
        </Button>
        <span className="text-sm text-muted-foreground">{spotsLeft} spots left</span>
      </div>

      <Modal
        open={join.isOpen}
        onOpenChange={join.setOpen}
        title="Join this event?"
        description="This is a placeholder action — joining will be wired up to the API in a later phase."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={join.close}>
            Cancel
          </Button>
          <Button onClick={join.close}>Confirm</Button>
        </div>
      </Modal>
    </PageContainer>
  );
}
