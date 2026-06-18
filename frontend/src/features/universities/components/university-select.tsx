"use client";

import * as React from "react";

import { UNIVERSITIES } from "../universities";

/**
 * Controlled university dropdown. The value is the canonical university name.
 * A stored value that isn't in the list (a legacy free-text account) is shown
 * as a selectable "(current)" option so it isn't silently lost.
 */
export function UniversitySelect({
  id,
  value,
  onChange,
  disabled,
  required,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
}) {
  const isKnown = value === "" || UNIVERSITIES.some((option) => option.name === value);

  return (
    <select
      id={id}
      name={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      required={required}
      className="flex h-10 w-full appearance-none rounded-md border border-input bg-surface px-3 text-sm text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
    >
      <option value="" disabled>
        Select your university
      </option>
      {!isKnown ? <option value={value}>{value} (current)</option> : null}
      {UNIVERSITIES.map((option) => (
        <option key={option.slug} value={option.name}>
          {option.name}
        </option>
      ))}
    </select>
  );
}
