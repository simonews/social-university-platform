import { notFound } from "next/navigation";

import { EventDetail } from "@/features/events/components/event-detail";
import { getMockEventById } from "@/features/events/mock";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const event = getMockEventById(id);

  if (!event) {
    notFound();
  }

  return <EventDetail event={event} />;
}
