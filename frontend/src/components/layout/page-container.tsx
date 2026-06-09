import * as React from "react";

import { cn } from "@/lib/utils";

/** Mobile-first centered content column with consistent horizontal padding. */
export function PageContainer({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("mx-auto w-full max-w-lg px-4", className)} {...props}>
      {children}
    </div>
  );
}
