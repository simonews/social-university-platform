"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUp, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageContainer } from "@/components/layout/page-container";
import { formatDateTime } from "@/lib/date-format";
import { getMyReliability, getMyReliabilityHistory } from "@/services/reliability/reliability-api";
import { ApiError } from "@/services/api-error";
import { useAuth } from "@/features/auth/use-auth";
import { RELIABILITY_ACTION_LABELS } from "@/features/reliability/labels";
import type { ReliabilityHistoryItem, ReliabilitySummary } from "@/features/reliability/types";

type ScreenState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; summary: ReliabilitySummary; items: ReliabilityHistoryItem[] };

export function ReliabilityHistoryScreen() {
  const { isAuthenticated, isLoading: authLoading, logout } = useAuth();
  const [state, setState] = React.useState<ScreenState>({ status: "loading" });

  const load = React.useCallback(async () => {
    if (!isAuthenticated) {
      return;
    }
    setState({ status: "loading" });
    try {
      const [summary, history] = await Promise.all([
        getMyReliability(),
        getMyReliabilityHistory({ limit: 50 }),
      ]);
      setState({ status: "ready", summary, items: history.items });
    } catch (caught) {
      if (caught instanceof ApiError && caught.isUnauthorized) {
        logout();
        return;
      }
      setState({ status: "error" });
    }
  }, [isAuthenticated, logout]);

  React.useEffect(() => {
    void load();
  }, [load]);

  if (authLoading) {
    return <HistorySkeleton />;
  }
  if (!isAuthenticated) {
    return (
      <PageContainer className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Reliability history</h1>
          <p className="max-w-xs text-sm text-muted-foreground">
            Log in to see your reliability score and history.
          </p>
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
  if (state.status === "loading") {
    return <HistorySkeleton />;
  }
  if (state.status === "error") {
    return (
      <PageContainer className="flex flex-col gap-6">
        <BackLink />
        <Header />
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          <p className="max-w-xs text-sm text-muted-foreground">
            Couldn&rsquo;t load your reliability history. Please try again.
          </p>
          <Button variant="outline" onClick={load}>
            Retry
          </Button>
        </div>
      </PageContainer>
    );
  }

  const { summary, items } = state;
  const clamped = Math.max(0, Math.min(100, summary.reliabilityScore));

  return (
    <PageContainer className="flex flex-col gap-6">
      <BackLink />
      <Header />

      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-medium">
              <ShieldCheck className="size-4 text-accent" />
              Reliability score
            </span>
            <span className="text-2xl font-semibold text-accent">{clamped}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Evaluated" value={summary.totalEventsEvaluated} />
            <Stat label="Attended" value={summary.attendedCount} />
            <Stat label="No-shows" value={summary.noShowCount} />
          </div>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <ShieldCheck className="size-8 text-muted-foreground" />
          <p className="max-w-xs text-sm text-muted-foreground">
            No reliability activity yet. Attend events to build your score.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">Recent activity</h2>
          {items.map((item) => (
            <HistoryRow key={item.id} item={item} />
          ))}
        </div>
      )}
    </PageContainer>
  );
}

function HistoryRow({ item }: { item: ReliabilityHistoryItem }) {
  const positive = item.scoreDelta > 0;
  const negative = item.scoreDelta < 0;
  const label = RELIABILITY_ACTION_LABELS[item.action];

  return (
    <div className="flex items-start gap-3 rounded-lg border border-border bg-surface p-3">
      <span
        className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${
          positive
            ? "bg-emerald-50 text-emerald-600"
            : negative
              ? "bg-destructive/10 text-destructive"
              : "bg-elevated text-muted-foreground"
        }`}
      >
        {positive ? (
          <ArrowUp className="size-4" />
        ) : negative ? (
          <ArrowDown className="size-4" />
        ) : (
          <ShieldCheck className="size-4" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-foreground">{label}</span>
          <span
            className={`text-sm font-semibold ${
              positive ? "text-emerald-600" : negative ? "text-destructive" : "text-muted-foreground"
            }`}
          >
            {item.scoreDelta > 0 ? `+${item.scoreDelta}` : item.scoreDelta}
          </span>
        </div>
        {item.event ? (
          <p className="truncate text-xs text-muted-foreground">{item.event.title}</p>
        ) : null}
        {item.reason ? <p className="text-xs text-muted-foreground">{item.reason}</p> : null}
        <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(item.createdAt)}</p>
      </div>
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

function Header() {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold tracking-tight">Reliability history</h1>
      <p className="text-sm text-muted-foreground">How your score has changed over time.</p>
    </header>
  );
}

function BackLink() {
  return (
    <Link
      href="/profile"
      className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4" /> Back to profile
    </Link>
  );
}

function HistorySkeleton() {
  return (
    <PageContainer className="flex flex-col gap-6" aria-busy="true">
      <div className="h-4 w-28 animate-pulse rounded bg-elevated" />
      <div className="h-7 w-48 animate-pulse rounded bg-elevated" />
      <div className="h-28 w-full animate-pulse rounded-xl bg-elevated" />
      <div className="flex flex-col gap-2">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="h-16 w-full animate-pulse rounded-lg bg-elevated" />
        ))}
      </div>
    </PageContainer>
  );
}
