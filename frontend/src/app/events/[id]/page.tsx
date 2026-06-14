import type { Metadata } from "next";

import { EventDetailScreen } from "@/features/events/components/event-detail-screen";

export const metadata: Metadata = { title: "Event" };

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EventDetailScreen eventId={id} />;
}
