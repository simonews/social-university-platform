import type { Metadata } from "next";

import { PageContainer } from "@/components/layout/page-container";
import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <PageContainer className="flex min-h-[70vh] items-center justify-center py-8">
      <div className="w-full max-w-sm">
        <RegisterForm />
      </div>
    </PageContainer>
  );
}
