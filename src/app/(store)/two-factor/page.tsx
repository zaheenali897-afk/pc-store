import type { Metadata } from "next";
import { verifyLogin } from "@/app/actions/auth";
import { AuthPage } from "@/components/auth-page";
import { ActionForm, Field, SubmitButton } from "@/components/form";

export const metadata: Metadata = { title: "Enter your code" };

export default function TwoFactorPage() {
  return (
    <AuthPage title="Enter your code">
      <p className="text-muted">Open your authenticator app and enter the 6-digit code. A backup code also works.</p>
      <ActionForm action={verifyLogin} className="space-y-5">
        <Field label="Code" name="code" autoComplete="one-time-code" autoFocus required maxLength={20} />
        <SubmitButton className="button-primary w-full">Continue</SubmitButton>
      </ActionForm>
    </AuthPage>
  );
}
