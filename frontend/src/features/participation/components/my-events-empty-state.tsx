import Link from "next/link";
import { CalendarSearch } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Shown when the current filter returns no participations. */
export function MyEventsEmptyState({ message }: { message?: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <CalendarSearch className="size-8 text-muted-foreground" />
      <p className="max-w-xs text-sm text-muted-foreground">
        {message ?? "You don't have any events here yet."}
      </p>
      <Button asChild variant="outline">
        <Link href="/">Browse events</Link>
      </Button>
    </div>
  );
}
