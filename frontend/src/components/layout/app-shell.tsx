import * as React from "react";
import Link from "next/link";

import { env } from "@/lib/env";
import { BottomNavigation } from "./bottom-navigation";

/**
 * App-wide layout frame: a persistent top bar with the wordmark, a scrollable
 * content area, and the fixed bottom navigation. Wraps every page via the root
 * layout.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar />
      <main className="flex-1 pb-24 pt-5">{children}</main>
      <BottomNavigation />
    </div>
  );
}

function TopBar() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-lg items-center px-4">
        <Link
          href="/"
          aria-label={`${env.appName} home`}
          className="inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span className="size-2.5 rounded-full bg-accent" aria-hidden />
          <span className="font-serif text-2xl font-semibold italic tracking-tight text-primary md:text-3xl">
            {env.appName}
          </span>
        </Link>
      </div>
    </header>
  );
}
