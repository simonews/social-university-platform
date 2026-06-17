import type { Metadata } from "next";

import { ReliabilityHistoryScreen } from "@/features/reliability/components/reliability-history-screen";

export const metadata: Metadata = { title: "Reliability history" };

export default function ReliabilityHistoryPage() {
  return <ReliabilityHistoryScreen />;
}
