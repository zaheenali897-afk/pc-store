import type { Metadata } from "next";
import { trackOrder } from "@/app/actions/checkout";
import { AuthPage } from "@/components/auth-page";
import { ActionForm, Field, SubmitButton } from "@/components/form";

export const metadata: Metadata = { title: "Track an order" };

export default function TrackPage() {
  return (
    <AuthPage title="Track an order">
      <ActionForm action={trackOrder} className="space-y-5">
        <Field label="Order number" name="number" inputMode="numeric" required />
        <Field label="Email used for the order" name="email" type="email" autoComplete="email" required />
        <SubmitButton className="button-primary w-full">Find my order</SubmitButton>
      </ActionForm>
    </AuthPage>
  );
}
