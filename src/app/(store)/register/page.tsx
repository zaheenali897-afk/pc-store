import type { Metadata } from "next";
import Link from "next/link";
import { register } from "@/app/actions/auth";
import { AuthPage } from "@/components/auth-page";
import { ActionForm, Field, SubmitButton } from "@/components/form";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <AuthPage title="Create an account">
      <ActionForm action={register} className="space-y-5">
        <Field label="Name" name="name" autoComplete="name" required maxLength={100} />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" required minLength={10} hint="At least 10 characters." />
        <SubmitButton className="button-primary w-full">Create account</SubmitButton>
      </ActionForm>
      <p className="text-muted">Already have one? <Link href="/login" className="text-link">Log in</Link></p>
    </AuthPage>
  );
}
