"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ChevronRight, ShieldCheck } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { getMyReliability } from "@/services/reliability/reliability-api";
import { ApiError } from "@/services/api-error";
import { useAuth } from "@/features/auth/use-auth";
import type { ReliabilitySummary } from "@/features/reliability/types";

type CardState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; summary: ReliabilitySummary };

/** Concise reliability card for the profile: score, meter, counts and a link. */
export function ReliabilitySummaryCard({ fallbackScore }: { fallbackScore: number }) {
  const { logout } = useAuth();
  const [state, setState] = React.useState<CardState>({ status: "loading" });

  const load = React.useCallback(async () => {
    setState({ status: "loading" });
    try {
      const summary = await getMyReliability();
      setState({ status: "ready", summary });
    } catch (caught) {
      if (caught instanceof ApiError && caught.isUnauthorized) {
        logout();
        return;
      }
      setState({ status: "error" });
    }
  }, [logout]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const score = state.status === "ready" ? state.summary.reliabilityScore : fallbackScore;
  const clamped = Math.max(0, Math.min(100, score));

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-sm font-medium">
            <ShieldCheck className="size-4 text-accent" />
            Reliability score
          </span>
          <span className="text-lg font-semibold text-accent">{clamped}</span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
          <motion.div
            className="h-full rounded-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${clamped}%` }}
            transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
          />
        </div>

        {state.status === "ready" ? (
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Evaluated" value={state.summary.totalEventsEvaluated} />
            <Stat label="Attended" value={state.summary.attendedCount} />
            <Stat label="No-shows" value={state.summary.noShowCount} />
          </div>
        ) : state.status === "loading" ? (
          <div className="h-14 w-full animate-pulse rounded-md bg-elevated" />
        ) : (
          <p className="text-xs text-muted-foreground">
            Couldn&rsquo;t load your stats.{" "}
            <button type="button" onClick={load} className="font-medium text-accent underline">
              Retry
            </button>
          </p>
        )}

        <Link
          href="/profile/reliability"
          className="inline-flex items-center justify-between rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/40"
        >
          View reliability history
          <ChevronRight className="size-4 text-muted-foreground" />
        </Link>
      </CardContent>
    </Card>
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
