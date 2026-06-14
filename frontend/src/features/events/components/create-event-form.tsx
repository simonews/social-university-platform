"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/features/auth/use-auth";
import { createEvent } from "@/services/events/events-api";
import { ApiError } from "@/services/api-error";
import type { CreateEventRequest } from "@/features/events/types";

import { EventForm, type EventFormValues } from "./event-form";

export function CreateEventForm() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  if (authLoading) {
    return <div className="h-72 w-full animate-pulse rounded-xl bg-elevated" />;
  }
  if (!isAuthenticated) {
    return <SignedOutCard />;
  }
  return <CreateEventFields />;
}

function CreateEventFields() {
  const router = useRouter();
  const { logout } = useAuth();
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  async function handleCreate(values: EventFormValues) {
    setFormError(null);
    setSubmitting(true);

    // Create omits empty optionals (the backend treats them as "not set").
    const payload: CreateEventRequest = {
      title: values.title,
      locationName: values.locationName,
      startTime: values.startTime,
      visibility: values.visibility,
      ...(values.description !== null ? { description: values.description } : {}),
      ...(values.endTime !== null ? { endTime: values.endTime } : {}),
      ...(values.maxParticipants !== null ? { maxParticipants: values.maxParticipants } : {}),
      ...(values.tagIds.length ? { tagIds: values.tagIds } : {}),
      ...(values.newTags.length ? { newTags: values.newTags } : {}),
    };

    try {
      const created = await createEvent(payload);
      router.replace(`/events/${created.id}`);
    } catch (caught) {
      if (caught instanceof ApiError && caught.isUnauthorized) {
        logout();
        return;
      }
      setFormError(
        caught instanceof ApiError ? caught.message : "Something went wrong. Please try again.",
      );
      setSubmitting(false);
    }
  }

  return (
    <EventForm
      submitLabel="Publish event"
      submittingLabel="Publishing…"
      submitting={submitting}
      serverError={formError}
      onSubmit={handleCreate}
    />
  );
}

function SignedOutCard() {
  return (
    <Card className="w-full">
      <CardContent className="flex flex-col items-center gap-4 p-6 text-center">
        <p className="text-sm text-muted-foreground">Log in to create an event.</p>
        <div className="flex w-full max-w-xs flex-col gap-3">
          <Button asChild className="w-full">
            <Link href="/login">Log in</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/register">Create account</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
