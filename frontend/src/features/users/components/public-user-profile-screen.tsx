"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, GraduationCap, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TagPill } from "@/components/common/tag-pill";
import { PageContainer } from "@/components/layout/page-container";
import { ApiError } from "@/services/api-error";
import { getUserById, getUserInterests } from "@/services/users/users-api";
import { getUserReliability } from "@/services/reliability/reliability-api";
import { useAuth } from "@/features/auth/use-auth";
import { ReliabilityEntryRow } from "@/features/reliability/components/reliability-entry-row";
import type { PublicUserInterest, PublicUserProfile } from "@/features/users/types";
import type { ReliabilitySummary } from "@/features/reliability/types";

type Async<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };
type UserState =
  | { status: "loading" }
  | { status: "notfound" }
  | { status: "error" }
  | { status: "ready"; user: PublicUserProfile };

const MAX_PROFILE_ENTRIES = 6;

export function PublicUserProfileScreen({ userId }: { userId: string }) {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const [userState, setUserState] = React.useState<UserState>({ status: "loading" });
  const [interests, setInterests] = React.useState<Async<PublicUserInterest[]>>({ status: "loading" });
  const [reliability, setReliability] = React.useState<Async<ReliabilitySummary>>({ status: "loading" });

  const loadUser = React.useCallback(async () => {
    setUserState({ status: "loading" });
    try {
      const user = await getUserById(userId);
      setUserState({ status: "ready", user });
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 404) {
        setUserState({ status: "notfound" });
      } else {
        setUserState({ status: "error" });
      }
    }
  }, [userId]);

  const loadInterests = React.useCallback(async () => {
    setInterests({ status: "loading" });
    try {
      setInterests({ status: "ready", data: await getUserInterests(userId) });
    } catch {
      setInterests({ status: "error" });
    }
  }, [userId]);

  const loadReliability = React.useCallback(async () => {
    setReliability({ status: "loading" });
    try {
      setReliability({ status: "ready", data: await getUserReliability(userId) });
    } catch {
      setReliability({ status: "error" });
    }
  }, [userId]);

  React.useEffect(() => {
    void loadUser();
    void loadInterests();
    void loadReliability();
  }, [loadUser, loadInterests, loadReliability]);

  if (userState.status === "loading") {
    return <ProfileSkeleton />;
  }
  if (userState.status === "notfound") {
    return (
      <Message
        title="User not found"
        body="This profile doesn't exist or isn't available."
        action={
          <Button asChild variant="outline">
            <Link href="/">Back to events</Link>
          </Button>
        }
      />
    );
  }
  if (userState.status === "error") {
    return (
      <Message
        title="Something went wrong"
        body="Couldn't load this profile. Please try again."
        action={
          <Button
            variant="outline"
            onClick={() => {
              void loadUser();
              void loadInterests();
              void loadReliability();
            }}
          >
            Retry
          </Button>
        }
      />
    );
  }

  const { user } = userState;
  const isSelf = currentUser?.id === user.id;
  const meta = [user.university, user.course].filter(Boolean).join(" · ");

  return (
    <PageContainer className="flex flex-col gap-6">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back
      </button>

      <header className="flex items-center gap-4">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary/20 text-lg font-semibold text-accent">
          {initials(user.displayName)}
        </span>
        <div className="flex min-w-0 flex-col">
          <h1 className="truncate text-xl font-semibold tracking-tight">{user.displayName}</h1>
          <p className="text-sm text-muted-foreground">@{user.username}</p>
          {meta ? (
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <GraduationCap className="size-4" />
              {meta}
            </p>
          ) : null}
        </div>
      </header>

      {isSelf ? (
        <Link
          href="/profile"
          className="inline-flex w-fit items-center gap-1 text-xs font-medium text-accent underline"
        >
          This is your public profile — open your profile
        </Link>
      ) : null}

      {user.bio ? <p className="text-sm text-foreground/90">{user.bio}</p> : null}

      <ReliabilitySection state={reliability} onRetry={loadReliability} />

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Interests</h2>
        <InterestsSection state={interests} onRetry={loadInterests} />
      </section>

      <p className="text-xs text-muted-foreground">
        {user.createdEventsCount} created · {user.joinedEventsCount} joined
      </p>
    </PageContainer>
  );
}

function ReliabilitySection({
  state,
  onRetry,
}: {
  state: Async<ReliabilitySummary>;
  onRetry: () => void;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-sm font-medium">
            <ShieldCheck className="size-4 text-accent" />
            Reliability
          </span>
          {state.status === "ready" ? (
            <span className="text-lg font-semibold text-accent">
              {Math.max(0, Math.min(100, state.data.reliabilityScore))}
            </span>
          ) : null}
        </div>

        {state.status === "loading" ? (
          <div className="h-20 w-full animate-pulse rounded-md bg-elevated" />
        ) : state.status === "error" ? (
          <p className="text-sm text-muted-foreground">
            Couldn&rsquo;t load reliability.{" "}
            <button type="button" onClick={onRetry} className="font-medium text-accent underline">
              Retry
            </button>
          </p>
        ) : (
          <ReliabilityBody summary={state.data} />
        )}
      </CardContent>
    </Card>
  );
}

function ReliabilityBody({ summary }: { summary: ReliabilitySummary }) {
  const clamped = Math.max(0, Math.min(100, summary.reliabilityScore));
  const entries = summary.lastHistoryEntries.slice(0, MAX_PROFILE_ENTRIES);

  return (
    <>
      <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
        <div className="h-full rounded-full bg-primary" style={{ width: `${clamped}%` }} />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat label="Evaluated" value={summary.totalEventsEvaluated} />
        <Stat label="Attended" value={summary.attendedCount} />
        <Stat label="No-shows" value={summary.noShowCount} />
      </div>

      {entries.length === 0 ? (
        <p className="text-xs text-muted-foreground">No reliability history yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {entries.map((item) => (
            <ReliabilityEntryRow key={item.id} item={item} />
          ))}
        </div>
      )}
    </>
  );
}

function InterestsSection({
  state,
  onRetry,
}: {
  state: Async<PublicUserInterest[]>;
  onRetry: () => void;
}) {
  if (state.status === "loading") {
    return <div className="h-8 w-40 animate-pulse rounded-full bg-elevated" />;
  }
  if (state.status === "error") {
    return (
      <p className="text-sm text-muted-foreground">
        Couldn&rsquo;t load interests.{" "}
        <button type="button" onClick={onRetry} className="font-medium text-accent underline">
          Retry
        </button>
      </p>
    );
  }
  if (state.data.length === 0) {
    return <p className="text-sm text-muted-foreground">No interests yet.</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {state.data.map((tag) => (
        <TagPill key={tag.id} variant="primary">
          {tag.name}
        </TagPill>
      ))}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col items-center rounded-md border border-border bg-surface px-2 py-2">
      <span className="text-base font-semibold text-foreground">{value}</span>
      <span className="text-[11px] text-muted-foreground">{label}</span>
    </div>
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

function ProfileSkeleton() {
  return (
    <PageContainer className="flex flex-col gap-6" aria-busy="true">
      <div className="h-4 w-16 animate-pulse rounded bg-elevated" />
      <div className="flex items-center gap-4">
        <div className="size-16 animate-pulse rounded-full bg-elevated" />
        <div className="flex flex-col gap-2">
          <div className="h-5 w-32 animate-pulse rounded bg-elevated" />
          <div className="h-4 w-24 animate-pulse rounded bg-elevated" />
        </div>
      </div>
      <div className="h-40 w-full animate-pulse rounded-xl bg-elevated" />
      <div className="h-8 w-48 animate-pulse rounded-full bg-elevated" />
    </PageContainer>
  );
}

/** Up to two initials from a display name. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return (parts[0]!.charAt(0) + parts[parts.length - 1]!.charAt(0)).toUpperCase();
}
