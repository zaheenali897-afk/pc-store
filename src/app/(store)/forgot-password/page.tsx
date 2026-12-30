import type { Metadata } from "next";
import { requestReset } from "@/app/actions/auth";
import { AuthPage } from "@/components/auth-page";
import { ActionForm, Field, SubmitButton } from "@/components/form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <AuthPage title="Reset your password">
      <p className="text-muted">Enter your email address and we’ll send you a link.</p>
      <ActionForm action={requestReset} className="space-y-5">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <SubmitButton className="button-primary w-full">Send the link</SubmitButton>
      </ActionForm>
    </AuthPage>
  );
}
