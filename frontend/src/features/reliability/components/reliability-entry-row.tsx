import { ArrowDown, ArrowUp, ShieldCheck } from "lucide-react";

import { formatDateTime } from "@/lib/date-format";
import { RELIABILITY_ACTION_LABELS } from "@/features/reliability/labels";
import type { ReliabilityHistoryItem } from "@/features/reliability/types";

/** A single reliability history entry: action, delta (coloured), reason, event, date. */
export function ReliabilityEntryRow({ item }: { item: ReliabilityHistoryItem }) {
  const positive = item.scoreDelta > 0;
  const negative = item.scoreDelta < 0;
  const label = RELIABILITY_ACTION_LABELS[item.action];

  return (
    <div className="flex items-start gap-3 rounded-lg border border-border bg-surface p-3">
      <span
        className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${
          positive
            ? "bg-green-100 text-green-700"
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
              positive ? "text-green-700" : negative ? "text-destructive" : "text-muted-foreground"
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
