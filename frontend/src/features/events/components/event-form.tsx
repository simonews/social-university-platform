"use client";

import * as React from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TagPill } from "@/components/common/tag-pill";
import { cn } from "@/lib/utils";
import { searchTags } from "@/services/tags/tags-api";
import type { CreateEventNewTagInput, EventDetail, EventVisibility } from "@/features/events/types";
import type { Tag } from "@/features/tags/types";

/** A tag chosen in the form: either an existing tag (by id) or a new one (by name). */
export type SelectedTag =
  | { kind: "existing"; id: string; name: string }
  | { kind: "new"; name: string };

/** Prefill values for the form (datetime fields as local-input strings). */
export interface EventFormInitialValues {
  title: string;
  locationName: string;
  description: string;
  startLocal: string;
  endLocal: string;
  maxParticipants: string;
  visibility: EventVisibility;
  tags: SelectedTag[];
}

/** Normalized output handed to the parent on submit. */
export interface EventFormValues {
  title: string;
  locationName: string;
  startTime: string;
  description: string | null;
  endTime: string | null;
  maxParticipants: number | null;
  visibility: EventVisibility;
  tagIds: string[];
  newTags: CreateEventNewTagInput[];
}

const NEW_TAG_CATEGORY = "OTHER" as const;

const EMPTY_INITIAL: EventFormInitialValues = {
  title: "",
  locationName: "",
  description: "",
  startLocal: "",
  endLocal: "",
  maxParticipants: "",
  visibility: "PUBLIC",
  tags: [],
};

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

/** ISO string -> local "YYYY-MM-DDTHH:mm" value for a datetime-local input. */
function isoToLocalInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

/** Build prefill values from an existing event (used by the edit form). */
export function eventToFormInitial(event: EventDetail): EventFormInitialValues {
  return {
    title: event.title,
    locationName: event.locationName,
    description: event.description ?? "",
    startLocal: isoToLocalInput(event.startTime),
    endLocal: event.endTime ? isoToLocalInput(event.endTime) : "",
    maxParticipants: event.maxParticipants !== null ? String(event.maxParticipants) : "",
    visibility: event.visibility,
    tags: event.tags.map((tag) => ({ kind: "existing", id: tag.id, name: tag.name })),
  };
}

export function EventForm({
  initialValues,
  submitLabel,
  submittingLabel,
  submitting,
  serverError,
  onSubmit,
}: {
  initialValues?: EventFormInitialValues;
  submitLabel: string;
  submittingLabel: string;
  submitting: boolean;
  serverError: string | null;
  onSubmit: (values: EventFormValues) => void;
}) {
  const initial = initialValues ?? EMPTY_INITIAL;

  const [title, setTitle] = React.useState(initial.title);
  const [location, setLocation] = React.useState(initial.locationName);
  const [description, setDescription] = React.useState(initial.description);
  const [startLocal, setStartLocal] = React.useState(initial.startLocal);
  const [endLocal, setEndLocal] = React.useState(initial.endLocal);
  const [maxParticipants, setMaxParticipants] = React.useState(initial.maxParticipants);
  const [visibility, setVisibility] = React.useState<EventVisibility>(initial.visibility);
  const [selected, setSelected] = React.useState<SelectedTag[]>(initial.tags);

  const [tagQuery, setTagQuery] = React.useState("");
  const [results, setResults] = React.useState<Tag[]>([]);
  const [searching, setSearching] = React.useState(false);

  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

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

    const tagIds = selected
      .filter((tag): tag is { kind: "existing"; id: string; name: string } => tag.kind === "existing")
      .map((tag) => tag.id);
    const newTags = selected
      .filter((tag): tag is { kind: "new"; name: string } => tag.kind === "new")
      .map((tag) => ({ name: tag.name, category: NEW_TAG_CATEGORY }));

    onSubmit({
      title: title.trim(),
      locationName: location.trim(),
      startTime: startIso,
      description: description.trim() ? description.trim() : null,
      endTime: toIso(endLocal),
      maxParticipants: maxParticipants.trim() ? Number(maxParticipants) : null,
      visibility,
      tagIds,
      newTags,
    });
  }

  const availableResults = results.filter((tag) => !isSelected(tag.name));

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Card>
        <CardContent className="flex flex-col gap-5 p-5">
          {serverError ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {serverError}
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
              className="[color-scheme:light]"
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
              className="[color-scheme:light]"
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
            {submitting ? submittingLabel : submitLabel}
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
