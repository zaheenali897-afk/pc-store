import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { resetPassword } from "@/app/actions/auth";
import { AuthPage } from "@/components/auth-page";
import { ActionForm, Field, SubmitButton } from "@/components/form";

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

async function ResetForm({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token !== "string") return <p>This link has expired. <Link href="/forgot-password" className="text-link">Ask for a new one</Link></p>;
  return (
    <ActionForm action={resetPassword} className="space-y-5">
      <input type="hidden" name="token" value={token} />
      <Field label="New password" name="password" type="password" autoComplete="new-password" required minLength={10} hint="At least 10 characters." />
      <SubmitButton className="button-primary w-full">Change password</SubmitButton>
    </ActionForm>
  );
}

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthPage title="Choose a new password">
      <Suspense><ResetForm searchParams={searchParams} /></Suspense>
      <p><Link href="/login" className="text-link text-muted">Log in</Link></p>
    </AuthPage>
  );
}
