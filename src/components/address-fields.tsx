import { Field } from "@/components/form";
import { countryName } from "@/components/order-view";
import type { ShipTo } from "@/lib/orders";

export function AddressFields({ countries, address }: { countries: { code: string }[]; address?: Partial<ShipTo> }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Full name" name="name" autoComplete="name" required maxLength={100} defaultValue={address?.name} />
      <Field label="Phone" name="phone" type="tel" autoComplete="tel" required maxLength={25} defaultValue={address?.phone} />
      <Field label="Address" name="line1" autoComplete="address-line1" required maxLength={120} defaultValue={address?.line1} className="sm:col-span-2" />
      <Field label="Flat, building or floor" name="line2" autoComplete="address-line2" maxLength={120} defaultValue={address?.line2} className="sm:col-span-2" />
      <Field label="City" name="city" autoComplete="address-level2" required maxLength={80} defaultValue={address?.city} />
      <Field label="State or region" name="region" autoComplete="address-level1" maxLength={80} defaultValue={address?.region} />
      <Field label="Postal code" name="postalCode" autoComplete="postal-code" maxLength={16} defaultValue={address?.postalCode} />
      <Field as="select" label="Country" name="country" autoComplete="country" defaultValue={address?.country ?? countries[0].code}>
        {countries.map(({ code }) => <option key={code} value={code}>{countryName(code)}</option>)}
      </Field>
    </div>
  );
}
