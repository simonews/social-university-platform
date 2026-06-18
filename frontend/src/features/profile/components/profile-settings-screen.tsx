"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TagPill } from "@/components/common/tag-pill";
import { PageContainer } from "@/components/layout/page-container";
import { UniversitySelect } from "@/features/universities/components/university-select";
import { cn } from "@/lib/utils";
import { useAuth } from "@/features/auth/use-auth";
import { ApiError } from "@/services/api-error";
import { getMyInterests, replaceMyInterests, updateMyProfile } from "@/services/users/users-api";
import { createTag, searchTags } from "@/services/tags/tags-api";
import type { AuthUser } from "@/features/auth/types";
import type { UpdateProfileRequest } from "@/features/users/types";
import type { Tag } from "@/features/tags/types";

export function ProfileSettingsScreen() {
  const { user, isAuthenticated, isLoading, logout, refreshMe } = useAuth();

  if (isLoading) {
    return <SettingsSkeleton />;
  }
  if (!isAuthenticated || !user) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Profile settings</h1>
          <p className="max-w-xs text-sm text-muted-foreground">Log in to edit your profile.</p>
        </div>
        <Card className="w-full max-w-sm">
          <CardContent className="flex flex-col gap-3 p-5">
            <Button asChild className="w-full">
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/register">Create account</Link>
            </Button>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="flex flex-col gap-6">
      <Link
        href="/profile"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to profile
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Profile settings</h1>
        <p className="text-sm text-muted-foreground">Update your public details and interests.</p>
      </header>

      <ProfileForm user={user} onSaved={refreshMe} onUnauthorized={logout} />
      <InterestsEditor onSaved={refreshMe} onUnauthorized={logout} />
    </PageContainer>
  );
}

function ProfileForm({
  user,
  onSaved,
  onUnauthorized,
}: {
  user: AuthUser;
  onSaved: () => Promise<void> | void;
  onUnauthorized: () => void;
}) {
  const [displayName, setDisplayName] = React.useState(user.displayName);
  const [university, setUniversity] = React.useState(user.university);
  const [course, setCourse] = React.useState(user.course ?? "");
  const [bio, setBio] = React.useState(user.bio ?? "");

  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  function validate(): Record<string, string> {
    const errors: Record<string, string> = {};
    const name = displayName.trim();
    if (name.length < 1 || name.length > 100) {
      errors.displayName = "Display name must be 1–100 characters.";
    }
    const uni = university.trim();
    if (uni.length < 1 || uni.length > 100) {
      errors.university = "University is required (1–100 characters).";
    }
    if (course.trim().length > 100) {
      errors.course = "Course must be at most 100 characters.";
    }
    if (bio.length > 500) {
      errors.bio = "Bio must be at most 500 characters.";
    }
    return errors;
  }

  async function handleSave() {
    setError(null);
    setSuccess(false);
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    // displayName/university are required; course can't be cleared via this form
    // (the backend rejects an empty value), so it's only sent when non-empty.
    const payload: UpdateProfileRequest = {
      displayName: displayName.trim(),
      university: university.trim(),
      bio: bio.trim(),
    };
    if (course.trim()) {
      payload.course = course.trim();
    }

    setSaving(true);
    try {
      await updateMyProfile(payload);
      await onSaved();
      setSuccess(true);
    } catch (caught) {
      if (caught instanceof ApiError && caught.isUnauthorized) {
        onUnauthorized();
        return;
      }
      setError(
        caught instanceof ApiError ? caught.message : "Couldn't save your profile. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-5 p-5">
        <h2 className="text-sm font-medium text-foreground">Profile</h2>

        {error ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {success ? (
          <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-accent">
            Profile updated.
          </p>
        ) : null}

        <Field label="Display name" htmlFor="displayName" required error={fieldErrors.displayName}>
          <Input
            id="displayName"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={100}
            disabled={saving}
          />
        </Field>

        <Field label="Username" htmlFor="username" hint="Usernames can't be changed.">
          <Input id="username" value={`@${user.username}`} disabled readOnly />
        </Field>

        <Field label="University" htmlFor="university" required error={fieldErrors.university}>
          <UniversitySelect
            id="university"
            value={university}
            onChange={setUniversity}
            required
            disabled={saving}
          />
        </Field>

        <Field label="Course" htmlFor="course" hint="Optional." error={fieldErrors.course}>
          <Input
            id="course"
            value={course}
            onChange={(event) => setCourse(event.target.value)}
            placeholder="e.g. Computer Science"
            maxLength={100}
            disabled={saving}
          />
        </Field>

        <Field label="Bio" htmlFor="bio" hint="Optional, up to 500 characters." error={fieldErrors.bio}>
          <textarea
            id="bio"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            rows={3}
            maxLength={500}
            disabled={saving}
            className="flex min-h-20 w-full rounded-md border border-input bg-surface px-3 py-2 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
          />
        </Field>

        <Button onClick={handleSave} disabled={saving} className="mt-1 w-fit">
          {saving ? "Saving…" : "Save profile"}
        </Button>
      </CardContent>
    </Card>
  );
}

function InterestsEditor({
  onSaved,
  onUnauthorized,
}: {
  onSaved: () => Promise<void> | void;
  onUnauthorized: () => void;
}) {
  const [selected, setSelected] = React.useState<{ id: string; name: string }[]>([]);
  const [loadState, setLoadState] = React.useState<"loading" | "error" | "ready">("loading");

  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<Tag[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [adding, setAdding] = React.useState(false);

  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoadState("loading");
    try {
      const interests = await getMyInterests();
      setSelected(interests.map((tag) => ({ id: tag.id, name: tag.name })));
      setLoadState("ready");
    } catch (caught) {
      if (caught instanceof ApiError && caught.isUnauthorized) {
        onUnauthorized();
        return;
      }
      setLoadState("error");
    }
  }, [onUnauthorized]);

  React.useEffect(() => {
    void load();
  }, [load]);

  React.useEffect(() => {
    const q = query.trim();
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
  }, [query]);

  const has = React.useCallback(
    (name: string) => selected.some((tag) => tag.name.toLowerCase() === name.trim().toLowerCase()),
    [selected],
  );

  function addExisting(tag: Tag) {
    if (!has(tag.name)) {
      setSelected((prev) => [...prev, { id: tag.id, name: tag.name }]);
      setSuccess(false);
    }
    setQuery("");
    setResults([]);
  }

  async function addFromQuery() {
    const value = query.trim();
    if (value.length < 2 || has(value)) {
      setQuery("");
      setResults([]);
      return;
    }
    const match = results.find((tag) => tag.name.toLowerCase() === value.toLowerCase());
    if (match) {
      addExisting(match);
      return;
    }
    setError(null);
    setAdding(true);
    try {
      const created = await createTag(value);
      setSelected((prev) =>
        has(created.name) ? prev : [...prev, { id: created.id, name: created.name }],
      );
      setSuccess(false);
      setQuery("");
      setResults([]);
    } catch (caught) {
      if (caught instanceof ApiError && caught.isUnauthorized) {
        onUnauthorized();
        return;
      }
      setError(caught instanceof ApiError ? caught.message : "Couldn't add that tag.");
    } finally {
      setAdding(false);
    }
  }

  function removeAt(index: number) {
    setSelected((prev) => prev.filter((_, current) => current !== index));
    setSuccess(false);
  }

  async function handleSave() {
    setError(null);
    setSuccess(false);
    setSaving(true);
    try {
      await replaceMyInterests(selected.map((tag) => tag.id));
      await onSaved();
      setSuccess(true);
    } catch (caught) {
      if (caught instanceof ApiError && caught.isUnauthorized) {
        onUnauthorized();
        return;
      }
      setError(
        caught instanceof ApiError ? caught.message : "Couldn't save your interests. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const availableResults = results.filter((tag) => !has(tag.name));
  const busy = saving || adding;

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <h2 className="text-sm font-medium text-foreground">Interests</h2>

        {error ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {success ? (
          <p className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-accent">
            Interests updated.
          </p>
        ) : null}

        {loadState === "loading" ? (
          <div className="h-8 w-44 animate-pulse rounded-full bg-elevated" />
        ) : loadState === "error" ? (
          <p className="text-sm text-muted-foreground">
            Couldn&rsquo;t load your interests.{" "}
            <button type="button" onClick={load} className="font-medium text-accent underline">
              Retry
            </button>
          </p>
        ) : (
          <>
            <div className="flex gap-2">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void addFromQuery();
                  }
                }}
                placeholder="Search or add a tag"
                disabled={busy}
              />
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="Add tag"
                onClick={() => void addFromQuery()}
                disabled={busy || query.trim().length < 2}
              >
                <Plus />
              </Button>
            </div>

            {query.trim().length >= 2 ? (
              <div>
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
                    {adding ? "Adding…" : `No match — press + to create "${query.trim()}".`}
                  </p>
                )}
              </div>
            ) : null}

            {selected.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {selected.map((tag, index) => (
                  <TagPill key={tag.id} variant="primary" onRemove={() => removeAt(index)}>
                    {tag.name}
                  </TagPill>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No interests yet. Add a few above.</p>
            )}

            <Button onClick={handleSave} disabled={busy} className={cn("mt-1 w-fit")}>
              {saving ? "Saving…" : "Save interests"}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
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

function SettingsSkeleton() {
  return (
    <PageContainer className="flex flex-col gap-6" aria-busy="true">
      <div className="h-4 w-28 animate-pulse rounded bg-elevated" />
      <div className="h-7 w-44 animate-pulse rounded bg-elevated" />
      <div className="h-72 w-full animate-pulse rounded-xl bg-elevated" />
      <div className="h-40 w-full animate-pulse rounded-xl bg-elevated" />
    </PageContainer>
  );
}
