"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UniversitySelect } from "@/features/universities/components/university-select";
import { useAuth } from "@/features/auth/use-auth";
import { ApiError } from "@/services/api-error";

import { AuthCard, Field, FormError } from "./auth-card";

const PASSWORD_HINT = "At least 8 characters, with an uppercase letter, a lowercase letter and a number.";

export function RegisterForm() {
  const router = useRouter();
  const { register, isAuthenticated, isLoading } = useAuth();

  const [form, setForm] = React.useState({
    email: "",
    username: "",
    displayName: "",
    password: "",
    university: "",
    course: "",
  });
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/profile");
    }
  }, [isAuthenticated, isLoading, router]);

  function update(field: keyof typeof form) {
    return (event: React.ChangeEvent<HTMLInputElement>) =>
      setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!form.university) {
      setError("Please select your university.");
      return;
    }
    setSubmitting(true);
    try {
      const course = form.course.trim();
      await register({
        email: form.email.trim(),
        username: form.username.trim(),
        displayName: form.displayName.trim(),
        password: form.password,
        university: form.university.trim(),
        ...(course ? { course } : {}),
      });
      router.replace("/profile");
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Something went wrong. Please try again.",
      );
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Join your campus community."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-accent hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {error ? <FormError message={error} /> : null}

        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={update("email")}
            placeholder="you@studio.university.it"
            required
            disabled={submitting}
          />
        </Field>

        <Field label="Username" htmlFor="username">
          <Input
            id="username"
            name="username"
            autoComplete="username"
            value={form.username}
            onChange={update("username")}
            placeholder="giuliarossi"
            required
            disabled={submitting}
          />
        </Field>

        <Field label="Display name" htmlFor="displayName">
          <Input
            id="displayName"
            name="displayName"
            autoComplete="name"
            value={form.displayName}
            onChange={update("displayName")}
            placeholder="Giulia Rossi"
            required
            disabled={submitting}
          />
        </Field>

        <Field label="Password" htmlFor="password" hint={PASSWORD_HINT}>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={update("password")}
            placeholder="••••••••"
            required
            disabled={submitting}
          />
        </Field>

        <Field label="University" htmlFor="university">
          <UniversitySelect
            id="university"
            value={form.university}
            onChange={(value) => setForm((current) => ({ ...current, university: value }))}
            required
            disabled={submitting}
          />
        </Field>

        <Field label="Course" htmlFor="course" hint="Optional">
          <Input
            id="course"
            name="course"
            value={form.course}
            onChange={update("course")}
            placeholder="Computer Science"
            disabled={submitting}
          />
        </Field>

        <Button type="submit" className="mt-1 w-full" disabled={submitting}>
          {submitting ? "Creating account…" : "Create account"}
        </Button>
      </form>
    </AuthCard>
  );
}
