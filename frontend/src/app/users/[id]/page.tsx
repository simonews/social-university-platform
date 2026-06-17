import type { Metadata } from "next";

import { PublicUserProfileScreen } from "@/features/users/components/public-user-profile-screen";

export const metadata: Metadata = { title: "Profile" };

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PublicUserProfileScreen userId={id} />;
}
