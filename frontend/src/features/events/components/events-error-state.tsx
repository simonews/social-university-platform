"use client";

import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Shown when an events request fails; offers a retry. */
export function EventsErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <AlertTriangle className="size-8 text-destructive" />
      <p className="max-w-xs text-sm text-muted-foreground">
        {message ?? "Couldn't load events. Please check your connection and try again."}
      </p>
      <Button variant="outline" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
