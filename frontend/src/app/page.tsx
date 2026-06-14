import { PageContainer } from "@/components/layout/page-container";
import { EventsFeed } from "@/features/events/components/events-feed";

export default function HomePage() {
  return (
    <PageContainer className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium text-accent">Discover</p>
        <h1 className="text-2xl font-semibold tracking-tight">What&rsquo;s happening on campus</h1>
        <p className="text-sm text-muted-foreground">
          Find events, study groups, and people who share your interests.
        </p>
      </header>

      <EventsFeed />
    </PageContainer>
  );
}
