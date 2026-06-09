"use client";

import * as React from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TagPill } from "@/components/common/tag-pill";

/**
 * Placeholder "create event" form. It manages local state only — there is no
 * submission or persistence yet (mock data / foundation phase).
 */
export function CreateEventForm() {
  const [title, setTitle] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [tagDraft, setTagDraft] = React.useState("");
  const [tags, setTags] = React.useState<string[]>([]);

  function addTag() {
    const value = tagDraft.trim().toLowerCase();
    if (value && !tags.includes(value)) {
      setTags((prev) => [...prev, value]);
    }
    setTagDraft("");
  }

  function removeTag(tag: string) {
    setTags((prev) => prev.filter((current) => current !== tag));
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-5 p-5">
        <Field label="Title">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Sunset 5K Run"
          />
        </Field>

        <Field label="Location">
          <Input
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="e.g. North Campus Track"
          />
        </Field>

        <Field label="Tags">
          <div className="flex gap-2">
            <Input
              value={tagDraft}
              onChange={(event) => setTagDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addTag();
                }
              }}
              placeholder="Add a tag and press Enter"
            />
            <Button type="button" variant="secondary" size="icon" aria-label="Add tag" onClick={addTag}>
              <Plus />
            </Button>
          </div>
          {tags.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <TagPill key={tag} variant="muted" onRemove={() => removeTag(tag)}>
                  #{tag}
                </TagPill>
              ))}
            </div>
          ) : null}
        </Field>

        <Button type="button" disabled={!title || !location}>
          Publish event
        </Button>
        <p className="text-xs text-muted-foreground">
          This form is a placeholder — submitting is disabled until the backend is connected.
        </p>
      </CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}
