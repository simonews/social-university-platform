import * as React from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

const variantStyles = {
  default: "border-border bg-surface text-foreground",
  primary: "border-primary/30 bg-primary/15 text-accent",
  muted: "border-transparent bg-elevated text-muted-foreground",
} as const;

export interface TagPillProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof variantStyles;
  /** When provided, renders a small remove button inside the pill. */
  onRemove?: () => void;
}

/** Compact rounded label used for interests, categories and tags. */
export function TagPill({
  variant = "default",
  onRemove,
  className,
  children,
  ...props
}: TagPillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        variantStyles[variant],
        className,
      )}
      {...props}
    >
      {children}
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove tag"
          className="-mr-1 rounded-full p-0.5 transition-colors hover:bg-foreground/10"
        >
          <X className="size-3" />
        </button>
      ) : null}
    </span>
  );
}
