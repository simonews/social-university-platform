"use client";

import { motion } from "motion/react";
import { ShieldCheck } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

/** Visualizes the placeholder reliability score with an animated meter. */
export function ReliabilityCard({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-5">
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

        <p className="text-xs text-muted-foreground">
          A placeholder metric — the scoring model is implemented in a later phase.
        </p>
      </CardContent>
    </Card>
  );
}
