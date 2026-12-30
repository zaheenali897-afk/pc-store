import { Suspense } from "react";
import { updateProfile } from "@/app/actions/auth";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { requireUser } from "@/lib/session";

async function Profile() {
  const user = await requireUser();
  return (
    <ActionForm action={updateProfile} className="panel mt-8 max-w-xl space-y-5">
      <Field label="Name" name="name" autoComplete="name" required maxLength={100} defaultValue={user.name} />
      <Field label="Email" type="email" readOnly value={user.email} hint={user.emailVerified ? "Confirmed." : "Not confirmed yet."} />
      <SubmitButton>Save</SubmitButton>
    </ActionForm>
  );
}

export default function ProfilePage() {
  return <><h1 className="text-4xl sm:text-5xl">Profile</h1><Suspense fallback={<p className="mt-5 text-muted" role="status">Loading…</p>}><Profile /></Suspense></>;
}
