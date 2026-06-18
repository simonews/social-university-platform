import Link from "next/link";
import { CalendarOff } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Shown when the feed loads successfully but there are no events to display. */
export function EventsEmptyState({
  message,
  cta,
}: {
  message?: string;
  cta?: { label: string; href: string };
}) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <CalendarOff className="size-8 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">
        {message ?? "No upcoming events yet. Check back soon."}
      </p>
      {cta ? (
        <Button asChild variant="outline">
          <Link href={cta.href}>{cta.label}</Link>
        </Button>
      ) : null}
    </div>
  );
}
