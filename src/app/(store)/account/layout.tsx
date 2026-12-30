import type { Metadata } from "next";
import { logout } from "@/app/actions/auth";
import { AccountLinks } from "@/components/account-nav";

export const metadata: Metadata = { title: "Your account" };

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="wrap-page grid min-h-svh gap-10 py-12 sm:py-16 lg:grid-cols-[13rem_1fr]">
      <nav aria-label="Account" className="-mx-5 flex gap-1 overflow-x-auto px-5 lg:mx-0 lg:block lg:space-y-1 lg:self-start lg:px-0">
        <AccountLinks />
        <form action={logout}><button type="submit" className="tab whitespace-nowrap">Log out</button></form>
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
