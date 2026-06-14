"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TagPill } from "@/components/common/tag-pill";
import { cn } from "@/lib/utils";
import { useAuth } from "@/features/auth/use-auth";
import { createEvent } from "@/services/events/events-api";
import { searchTags } from "@/services/tags/tags-api";
import { ApiError } from "@/services/api-error";
import type { CreateEventRequest, EventVisibility } from "@/features/events/types";
import type { Tag } from "@/features/tags/types";

type SelectedTag =
  | { kind: "existing"; id: string; name: string }
  | { kind: "new"; name: string };

const NEW_TAG_CATEGORY = "OTHER" as const;

function normalize(name: string): string {
  return name.trim().toLowerCase();
}

/** Local datetime-input value (no zone) -> ISO string, or null if empty/invalid. */
function toIso(localValue: string): string | null {
  if (!localValue) {
    return null;
  }
  const date = new Date(localValue);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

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

  const [title, setTitle] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [startLocal, setStartLocal] = React.useState("");
  const [endLocal, setEndLocal] = React.useState("");
  const [maxParticipants, setMaxParticipants] = React.useState("");
  const [visibility, setVisibility] = React.useState<EventVisibility>("PUBLIC");
  const [selected, setSelected] = React.useState<SelectedTag[]>([]);

  const [tagQuery, setTagQuery] = React.useState("");
  const [results, setResults] = React.useState<Tag[]>([]);
  const [searching, setSearching] = React.useState(false);

  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  // Debounced tag autocomplete (backend requires q >= 2 chars).
  React.useEffect(() => {
    const q = tagQuery.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const handle = setTimeout(async () => {
      try {
        const found = await searchTags(q);
        if (!cancelled) {
          setResults(found);
        }
      } catch {
        if (!cancelled) {
          setResults([]);
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [tagQuery]);

  const isSelected = React.useCallback(
    (name: string) => selected.some((tag) => normalize(tag.name) === normalize(name)),
    [selected],
  );

  function addExisting(tag: Tag) {
    if (!isSelected(tag.name)) {
      setSelected((prev) => [...prev, { kind: "existing", id: tag.id, name: tag.name }]);
    }
    setTagQuery("");
    setResults([]);
  }

  function addFromQuery() {
    const value = tagQuery.trim();
    if (!value || isSelected(value)) {
      setTagQuery("");
      setResults([]);
      return;
    }
    const match = results.find((tag) => normalize(tag.name) === normalize(value));
    if (match) {
      addExisting(match);
      return;
    }
    setSelected((prev) => [...prev, { kind: "new", name: value }]);
    setTagQuery("");
    setResults([]);
  }

  function removeAt(index: number) {
    setSelected((prev) => prev.filter((_, current) => current !== index));
  }

  function validate(): Record<string, string> {
    const errors: Record<string, string> = {};

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      errors.title = "Title is required.";
    } else if (trimmedTitle.length < 3 || trimmedTitle.length > 80) {
      errors.title = "Title must be 3–80 characters.";
    }

    const trimmedLocation = location.trim();
    if (!trimmedLocation) {
      errors.location = "Location is required.";
    } else if (trimmedLocation.length < 2 || trimmedLocation.length > 120) {
      errors.location = "Location must be 2–120 characters.";
    }

    const start = startLocal ? new Date(startLocal) : null;
    if (!startLocal || !start || Number.isNaN(start.getTime())) {
      errors.startTime = "Start date and time is required.";
    } else if (start.getTime() <= Date.now()) {
      errors.startTime = "Start must be in the future.";
    }

    if (endLocal) {
      const end = new Date(endLocal);
      if (Number.isNaN(end.getTime())) {
        errors.endTime = "Invalid end date.";
      } else if (start && !Number.isNaN(start.getTime()) && end.getTime() <= start.getTime()) {
        errors.endTime = "End must be after the start.";
      }
    }

    if (maxParticipants.trim()) {
      const value = Number(maxParticipants);
      if (!Number.isInteger(value) || value < 1 || value > 500) {
        errors.maxParticipants = "Must be a whole number between 1 and 500.";
      }
    }

    return errors;
  }

  function handleError(caught: unknown) {
    if (caught instanceof ApiError && caught.isUnauthorized) {
      logout();
      return;
    }
    setFormError(
      caught instanceof ApiError ? caught.message : "Something went wrong. Please try again.",
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const startIso = toIso(startLocal);
    if (!startIso) {
      setFieldErrors({ startTime: "Start date and time is required." });
      return;
    }
    const endIso = toIso(endLocal);

    const tagIds = selected
      .filter((tag): tag is { kind: "existing"; id: string; name: string } => tag.kind === "existing")
      .map((tag) => tag.id);
    const newTags = selected
      .filter((tag): tag is { kind: "new"; name: string } => tag.kind === "new")
      .map((tag) => ({ name: tag.name, category: NEW_TAG_CATEGORY }));

    const payload: CreateEventRequest = {
      title: title.trim(),
      locationName: location.trim(),
      startTime: startIso,
      visibility,
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(endIso ? { endTime: endIso } : {}),
      ...(maxParticipants.trim() ? { maxParticipants: Number(maxParticipants) } : {}),
      ...(tagIds.length ? { tagIds } : {}),
      ...(newTags.length ? { newTags } : {}),
    };

    setSubmitting(true);
    try {
      const createdEvent = await createEvent(payload);
      router.replace(`/events/${createdEvent.id}`);
    } catch (caught) {
      handleError(caught);
      setSubmitting(false);
    }
  }

  const availableResults = results.filter((tag) => !isSelected(tag.name));

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card>
        <CardContent className="flex flex-col gap-5 p-5">
          {formError ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {formError}
            </p>
          ) : null}

          <Field label="Title" htmlFor="title" required error={fieldErrors.title}>
            <Input
              id="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Sunset 5K Run"
              disabled={submitting}
            />
          </Field>

          <Field label="Location" htmlFor="location" required error={fieldErrors.location}>
            <Input
              id="location"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="e.g. North Campus Track"
              disabled={submitting}
            />
          </Field>

          <Field label="Description" htmlFor="description" hint="Optional, up to 1000 characters.">
            <textarea
              id="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What's the plan?"
              rows={3}
              maxLength={1000}
              disabled={submitting}
              className="flex min-h-20 w-full rounded-md border border-input bg-surface px-3 py-2 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
            />
          </Field>

          <Field label="Starts" htmlFor="startTime" required error={fieldErrors.startTime}>
            <Input
              id="startTime"
              type="datetime-local"
              value={startLocal}
              onChange={(event) => setStartLocal(event.target.value)}
              disabled={submitting}
              className="[color-scheme:dark]"
            />
          </Field>

          <Field
            label="Ends"
            htmlFor="endTime"
            hint="Optional — must be after the start."
            error={fieldErrors.endTime}
          >
            <Input
              id="endTime"
              type="datetime-local"
              value={endLocal}
              onChange={(event) => setEndLocal(event.target.value)}
              disabled={submitting}
              className="[color-scheme:dark]"
            />
          </Field>

          <Field
            label="Max participants"
            htmlFor="maxParticipants"
            hint="Optional — leave empty for no limit."
            error={fieldErrors.maxParticipants}
          >
            <Input
              id="maxParticipants"
              type="number"
              min={1}
              max={500}
              value={maxParticipants}
              onChange={(event) => setMaxParticipants(event.target.value)}
              placeholder="e.g. 20"
              disabled={submitting}
            />
          </Field>

          <Field label="Visibility" htmlFor="visibility" hint="Private events are visible only to you.">
            <div className="flex gap-2" id="visibility">
              {(["PUBLIC", "PRIVATE"] as EventVisibility[]).map((option) => {
                const active = visibility === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setVisibility(option)}
                    aria-pressed={active}
                    disabled={submitting}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:opacity-50",
                      active
                        ? "border-primary/40 bg-primary/15 text-accent"
                        : "border-border bg-surface text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option === "PUBLIC" ? "Public" : "Private"}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label="Tags" htmlFor="tagQuery" hint="Search existing tags, or add your own.">
            <div className="flex gap-2">
              <Input
                id="tagQuery"
                value={tagQuery}
                onChange={(event) => setTagQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addFromQuery();
                  }
                }}
                placeholder="e.g. Calcetto"
                disabled={submitting}
              />
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="Add tag"
                onClick={addFromQuery}
                disabled={submitting || !tagQuery.trim()}
              >
                <Plus />
              </Button>
            </div>

            {tagQuery.trim().length >= 2 ? (
              <div className="mt-2">
                {searching ? (
                  <p className="text-xs text-muted-foreground">Searching…</p>
                ) : availableResults.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {availableResults.map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => addExisting(tag)}
                        className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                      >
                        #{tag.name}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No match — press + to add &ldquo;{tagQuery.trim()}&rdquo; as a new tag.
                  </p>
                )}
              </div>
            ) : null}

            {selected.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {selected.map((tag, index) => (
                  <TagPill
                    key={tag.kind === "existing" ? tag.id : `new-${normalize(tag.name)}`}
                    variant={tag.kind === "new" ? "primary" : "muted"}
                    onRemove={() => removeAt(index)}
                  >
                    #{tag.name}
                    {tag.kind === "new" ? " (new)" : ""}
                  </TagPill>
                ))}
              </div>
            ) : null}
          </Field>

          <Button type="submit" disabled={submitting} className="mt-1">
            {submitting ? "Publishing…" : "Publish event"}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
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
