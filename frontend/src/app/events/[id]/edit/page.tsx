import type { Metadata } from "next";

import { EditEventScreen } from "@/features/events/components/edit-event-screen";

export const metadata: Metadata = { title: "Edit event" };

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditEventScreen eventId={id} />;
}
