import type { Metadata } from "next";

import { PageContainer } from "@/components/layout/page-container";
import { EventCard } from "@/features/events/components/event-card";
import { ProfileHeader } from "@/features/profile/components/profile-header";
import { ReliabilityCard } from "@/features/profile/components/reliability-card";
import { MOCK_EVENTS } from "@/features/events/mock";
import { MOCK_PROFILE } from "@/features/profile/mock";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  const joined = MOCK_EVENTS.slice(0, 2);

  return (
    <PageContainer className="flex flex-col gap-8">
      <ProfileHeader profile={MOCK_PROFILE} />
      <ReliabilityCard score={MOCK_PROFILE.reliabilityScore} />

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Your events</h2>
        <div className="flex flex-col gap-4">
          {joined.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      </section>
    </PageContainer>
  );
}
