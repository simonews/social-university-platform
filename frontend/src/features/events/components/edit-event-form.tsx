"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/features/auth/use-auth";
import { updateEvent } from "@/services/events/events-api";
import { ApiError } from "@/services/api-error";
import type { EventDetail, UpdateEventRequest } from "@/features/events/types";

import { EventForm, eventToFormInitial, type EventFormValues } from "./event-form";

export function EditEventForm({ event }: { event: EventDetail }) {
  const router = useRouter();
  const { logout } = useAuth();
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  async function handleUpdate(values: EventFormValues) {
    setFormError(null);
    setSubmitting(true);

    // Edit sends every editable field; null clears the nullable ones.
    const payload: UpdateEventRequest = {
      title: values.title,
      locationName: values.locationName,
      startTime: values.startTime,
      description: values.description,
      endTime: values.endTime,
      maxParticipants: values.maxParticipants,
      visibility: values.visibility,
      tagIds: values.tagIds,
      newTags: values.newTags,
    };

    try {
      await updateEvent(event.id, payload);
      router.replace(`/events/${event.id}`);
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
      initialValues={eventToFormInitial(event)}
      submitLabel="Save changes"
      submittingLabel="Saving…"
      submitting={submitting}
      serverError={formError}
      onSubmit={handleUpdate}
    />
  );
}
