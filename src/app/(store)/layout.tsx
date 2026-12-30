import { ViewTransition } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getSettings } from "@/lib/settings";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const { store } = await getSettings();
  return (
    <>
      {store.mode === "demo" && <p className="bg-surface px-5 py-2 text-center text-sm">Demo store. Products are samples and orders are not sent.</p>}
      <SiteHeader />
      <ViewTransition>
        <main id="main" tabIndex={-1} className="lit outline-none">{children}</main>
      </ViewTransition>
      <SiteFooter />
    </>
  );
}
