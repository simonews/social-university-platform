import { CalendarOff } from "lucide-react";

/** Shown when the feed loads successfully but there are no events to display. */
export function EventsEmptyState({ message }: { message?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <CalendarOff className="size-8 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">
        {message ?? "No upcoming events yet. Check back soon."}
      </p>
    </div>
  );
}
