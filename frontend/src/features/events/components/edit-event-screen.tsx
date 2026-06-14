"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageContainer } from "@/components/layout/page-container";
import { useAuth } from "@/features/auth/use-auth";
import { getEventById } from "@/services/events/events-api";
import { ApiError } from "@/services/api-error";
import type { EventDetail } from "@/features/events/types";

import { EditEventForm } from "./edit-event-form";

type ScreenState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error" }
  | { status: "ready"; event: EventDetail };

export function EditEventScreen({ eventId }: { eventId: string }) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [state, setState] = React.useState<ScreenState>({ status: "loading" });

  const load = React.useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    setState({ status: "loading" });
    try {
      const event = await getEventById(eventId);
      setState({ status: "ready", event });
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 404) {
        setState({ status: "notfound" });
      } else {
        setState({ status: "error" });
      }
    }
  }, [eventId, isAuthenticated]);

  React.useEffect(() => {
    void load();
  }, [load]);

  if (authLoading) {
    return <EditSkeleton />;
  }
  if (!isAuthenticated) {
    return (
      <Message
        title="Log in to edit this event"
        body="You need to be signed in as the event's creator."
        action={
          <Button asChild>
            <Link href="/login">Log in</Link>
          </Button>
        }
      />
    );
  }
  if (state.status === "loading") {
    return <EditSkeleton />;
  }
  if (state.status === "notfound") {
    return (
      <Message
        title="Event not found"
        body="This event doesn't exist or isn't available to you."
        action={
          <Button asChild variant="outline">
            <Link href="/">Back to events</Link>
          </Button>
        }
      />
    );
  }
  if (state.status === "error") {
    return (
      <Message
        title="Something went wrong"
        body="Couldn't load this event. Please try again."
        action={
          <Button variant="outline" onClick={load}>
            Retry
          </Button>
        }
      />
    );
  }

  const { event } = state;
  const isCreator = user?.id === event.creator.id;
  if (!isCreator) {
    return (
      <Message
        title="You can't edit this event"
        body="Only the event's creator can edit it."
        action={
          <Button asChild variant="outline">
            <Link href={`/events/${event.id}`}>Back to event</Link>
          </Button>
        }
      />
    );
  }

  return (
    <PageContainer className="flex flex-col gap-6">
      <Link
        href={`/events/${event.id}`}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to event
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Edit event</h1>
        <p className="text-sm text-muted-foreground">Update the details below.</p>
      </header>
      <EditEventForm event={event} />
    </PageContainer>
  );
}

function Message({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <p className="max-w-xs text-sm text-muted-foreground">{body}</p>
      </div>
      {action}
    </PageContainer>
  );
}

function EditSkeleton() {
  return (
    <PageContainer className="flex flex-col gap-6" aria-busy="true">
      <div className="h-4 w-24 animate-pulse rounded bg-elevated" />
      <div className="h-7 w-40 animate-pulse rounded bg-elevated" />
      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="h-10 w-full animate-pulse rounded-md bg-elevated" />
          ))}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
