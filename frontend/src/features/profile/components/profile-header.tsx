import { TagPill } from "@/components/common/tag-pill";
import type { StudentProfile } from "@/features/profile/types";

export function ProfileHeader({ profile }: { profile: StudentProfile }) {
  const initial = profile.name.slice(0, 1).toUpperCase();

  return (
    <header className="flex flex-col items-center gap-4 text-center">
      <div className="flex size-20 items-center justify-center rounded-full bg-primary/20 text-2xl font-semibold text-accent">
        {initial}
      </div>

      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">{profile.name}</h1>
        <p className="text-sm text-muted-foreground">
          {profile.handle} · {profile.faculty}
        </p>
      </div>

      <p className="max-w-xs text-sm text-muted-foreground">{profile.bio}</p>

      <div className="flex flex-wrap justify-center gap-1.5">
        {profile.interests.map((interest) => (
          <TagPill key={interest} variant="muted">
            #{interest}
          </TagPill>
        ))}
      </div>

      <div className="flex gap-6">
        <Stat label="Hosted" value={profile.eventsHosted} />
        <Stat label="Joined" value={profile.eventsJoined} />
      </div>
    </header>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col">
      <span className="text-lg font-semibold">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
