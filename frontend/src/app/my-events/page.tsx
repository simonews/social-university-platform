import type { Metadata } from "next";

import { MyEventsScreen } from "@/features/participation/components/my-events-screen";

export const metadata: Metadata = { title: "My events" };

export default function MyEventsPage() {
  return <MyEventsScreen />;
}
