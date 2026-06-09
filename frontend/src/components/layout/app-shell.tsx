import * as React from "react";

import { BottomNavigation } from "./bottom-navigation";

/**
 * App-wide layout frame: a scrollable content area with bottom padding that
 * clears the fixed navigation bar. Wraps every page via the root layout.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex-1 pb-24 pt-6">{children}</main>
      <BottomNavigation />
    </div>
  );
}
