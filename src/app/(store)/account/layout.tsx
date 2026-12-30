import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/actions/auth";

export const metadata: Metadata = { title: "Your account" };

const links = [["/account", "Orders"], ["/account/wishlist", "Wishlist"], ["/account/addresses", "Addresses"], ["/account/profile", "Profile"], ["/account/security", "Security"]];

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="wrap-page grid min-h-svh gap-10 py-12 sm:py-16 lg:grid-cols-[13rem_1fr]">
      <nav aria-label="Account" className="-mx-5 flex gap-1 overflow-x-auto px-5 lg:mx-0 lg:block lg:px-0">
        {links.map(([href, label]) => <Link key={href} href={href} className="flex min-h-11 shrink-0 items-center px-3 text-muted hover:text-ink">{label}</Link>)}
        <form action={logout}><button type="submit" className="min-h-11 whitespace-nowrap px-3 text-muted hover:text-ink">Log out</button></form>
      </nav>
      <div>{children}</div>
    </div>
  );
}
