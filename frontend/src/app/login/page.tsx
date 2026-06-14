import type { Metadata } from "next";

import { PageContainer } from "@/components/layout/page-container";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <PageContainer className="flex min-h-[70vh] items-center justify-center">
      <div className="w-full max-w-sm">
        <LoginForm />
      </div>
    </PageContainer>
  );
}
