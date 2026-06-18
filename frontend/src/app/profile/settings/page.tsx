import type { Metadata } from "next";

import { ProfileSettingsScreen } from "@/features/profile/components/profile-settings-screen";

export const metadata: Metadata = { title: "Profile settings" };

export default function ProfileSettingsPage() {
  return <ProfileSettingsScreen />;
}
