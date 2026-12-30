import { Suspense } from "react";
import { changePassword, stopTwoFactor } from "@/app/actions/auth";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { TwoFactorSetup } from "@/components/two-factor-setup";
import { requireUser } from "@/lib/session";

async function Security() {
  const user = await requireUser();
  return (
    <>
      {user.role === "admin" && !user.twoFactorEnabled && <p className="mt-6 max-w-prose panel">Set up two-step login to open the admin. Every admin account needs it.</p>}
      <section className="mt-10">
        <h2 className="mb-5 text-2xl">Two-step login</h2>
        {user.twoFactorEnabled ? (
          <ActionForm action={stopTwoFactor} className="panel max-w-xl space-y-5">
            <p className="text-good">Two-step login is on.</p>
            <Field label="Your password" name="password" type="password" autoComplete="current-password" required />
            <SubmitButton className="button-quiet">Switch off</SubmitButton>
          </ActionForm>
        ) : <TwoFactorSetup />}
      </section>
      <section className="mt-14">
        <h2 className="mb-5 text-2xl">Change your password</h2>
        <ActionForm action={changePassword} className="panel max-w-xl space-y-5">
          <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" required />
          <Field label="New password" name="password" type="password" autoComplete="new-password" required minLength={10} hint="At least 10 characters." />
          <SubmitButton>Change password</SubmitButton>
        </ActionForm>
      </section>
    </>
  );
}

export default function SecurityPage() {
  return <><h1 className="text-4xl sm:text-5xl">Security</h1><Suspense fallback={<p className="mt-5 text-muted" role="status">Loading…</p>}><Security /></Suspense></>;
}
