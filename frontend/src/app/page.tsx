import { PageContainer } from "@/components/layout/page-container";
import { TagPill } from "@/components/common/tag-pill";
import { EventCard } from "@/features/events/components/event-card";
import { MOCK_EVENTS } from "@/features/events/mock";

const INTEREST_TAGS = ["Study", "Sports", "Music", "Volunteering", "Coding", "Design"];

export default function HomePage() {
  return (
    <PageContainer className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium text-accent">Discover</p>
        <h1 className="text-2xl font-semibold tracking-tight">What&rsquo;s happening on campus</h1>
        <p className="text-sm text-muted-foreground">
          Find events, study groups, and people who share your interests.
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Browse by interest</h2>
        <div className="flex flex-wrap gap-2">
          {INTEREST_TAGS.map((tag) => (
            <TagPill key={tag}>{tag}</TagPill>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Upcoming</h2>
        <div className="flex flex-col gap-4">
          {MOCK_EVENTS.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      </section>
    </PageContainer>
  );
}
