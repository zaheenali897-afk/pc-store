import { Suspense } from "react";
import { deleteAddress, saveAddress } from "@/app/actions/account";
import { AddressFields } from "@/components/address-fields";
import { ActionForm, Check, SubmitButton } from "@/components/form";
import { AddressLines } from "@/components/order-view";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getSettings } from "@/lib/settings";

async function Addresses() {
  const user = await requireUser();
  const [addresses, { shipping }] = await Promise.all([db.address.findMany({ where: { userId: user.id }, orderBy: { isDefault: "desc" } }), getSettings()]);
  return (
    <>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2">
        {addresses.map((address) => (
          <li key={address.id} className="bg-surface p-5">
            {address.isDefault && <p className="mb-2 text-sm">Used first at checkout</p>}
            <AddressLines address={address} />
            <form action={deleteAddress}><input type="hidden" name="id" value={address.id} /><button type="submit" className="mt-2 min-h-11 text-muted hover:text-ink">Delete</button></form>
          </li>
        ))}
      </ul>
      <h2 className="mb-5 mt-12 text-2xl">Add an address</h2>
      <ActionForm action={saveAddress} className="max-w-2xl space-y-5">
        <AddressFields countries={shipping.countries} address={{ name: user.name }} />
        <Check label="Use this first at checkout" name="isDefault" defaultChecked={addresses.length === 0} />
        <SubmitButton>Save address</SubmitButton>
      </ActionForm>
    </>
  );
}

export default function AddressesPage() {
  return <><h1 className="text-4xl sm:text-5xl">Addresses</h1><Suspense fallback={<p className="mt-5 text-muted" role="status">Loading…</p>}><Addresses /></Suspense></>;
}
