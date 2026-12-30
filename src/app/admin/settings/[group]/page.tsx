import { notFound } from "next/navigation";
import { saveSettings } from "@/app/actions/admin/store";
import { Editor } from "@/components/admin/editor";
import { adminPage, titled } from "@/components/admin/page";
import { SETTINGS } from "@/lib/admin/fields";
import { getSettings, type SettingKey } from "@/lib/settings";
import { onlinePaymentReady } from "@/lib/stripe";

export const metadata = titled("Settings");

export default adminPage("Settings", async ({ params }) => {
  const { group } = await params;
  if (!Object.hasOwn(SETTINGS, group)) notFound();
  const key = group as SettingKey;
  const { title, intro, fields } = SETTINGS[key];
  const settings = await getSettings();
  return (
    <>
      <h2 className="mb-6 text-2xl">{title}</h2>
      {intro && <p className="mb-6 max-w-prose text-muted">{intro}</p>}
      {key === "payments" && <p className="mb-6 max-w-prose text-muted">{onlinePaymentReady() ? "Card payment is connected to Stripe." : "Card payment is not connected. Add the Stripe keys on the server to use it. See docs/SETUP.md."}</p>}
      <Editor id={key} fields={fields} value={settings[key]} currency={settings.store.currency} action={saveSettings} submit="Save settings" />
    </>
  );
});
