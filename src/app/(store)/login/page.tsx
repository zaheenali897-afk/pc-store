import type { Metadata } from "next";
import Link from "next/link";
import { login } from "@/app/actions/auth";
import { AuthPage } from "@/components/auth-page";
import { ActionForm, Field, SubmitButton } from "@/components/form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthPage title="Log in">
      <ActionForm action={login} className="space-y-5">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <SubmitButton className="button-primary w-full">Log in</SubmitButton>
      </ActionForm>
      <p className="flex flex-wrap justify-between gap-3 text-muted">
        <Link href="/register" className="text-link">Create an account</Link>
        <Link href="/forgot-password" className="text-link">Forgot your password?</Link>
      </p>
    </AuthPage>
  );
}
