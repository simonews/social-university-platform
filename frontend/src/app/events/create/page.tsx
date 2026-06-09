import type { Metadata } from "next";

import { PageContainer } from "@/components/layout/page-container";
import { CreateEventForm } from "@/features/events/components/create-event-form";

export const metadata: Metadata = { title: "Create event" };

export default function CreateEventPage() {
  return (
    <PageContainer className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Create an event</h1>
        <p className="text-sm text-muted-foreground">Set the details and invite your campus.</p>
      </header>
      <CreateEventForm />
    </PageContainer>
  );
}
