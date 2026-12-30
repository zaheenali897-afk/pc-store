"use client";

import { useActionState } from "react";
import { finishTwoFactor, startTwoFactor } from "@/app/actions/auth";
import { ActionForm, Field, SubmitButton } from "@/components/form";

export function TwoFactorSetup() {
  const [setup, start] = useActionState(startTwoFactor, {});
  if (!setup.qr) {
    return (
      <form action={start} className="panel max-w-xl space-y-5">
        <Field label="Your password" name="password" type="password" autoComplete="current-password" required />
        <SubmitButton>Set up two-step login</SubmitButton>
        <p role="status" className="text-bad">{setup.error}</p>
      </form>
    );
  }
  return (
    <div className="panel max-w-xl space-y-6">
      <p>Scan this with an authenticator app such as Google Authenticator, 1Password or Aegis.</p>
      <div className="w-52 bg-white p-3" role="img" aria-label="QR code for your authenticator app" dangerouslySetInnerHTML={{ __html: setup.qr }} />
      <p className="text-sm text-muted">Or type this key: <code className="break-all text-ink">{setup.secret}</code></p>
      <div>
        <h3 className="text-lg">Backup codes</h3>
        <p className="mt-2 text-sm text-muted">Save these now. Each one works once if you lose your phone.</p>
        <ul className="mt-3 grid grid-cols-2 gap-2 font-mono text-sm">{setup.backupCodes?.map((code) => <li key={code}>{code}</li>)}</ul>
      </div>
      <ActionForm action={finishTwoFactor} className="space-y-5">
        <Field label="Code from your app" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} />
        <SubmitButton>Switch on</SubmitButton>
      </ActionForm>
    </div>
  );
}
