"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [["/account", "Orders"], ["/account/wishlist", "Wishlist"], ["/account/addresses", "Addresses"], ["/account/profile", "Profile"], ["/account/security", "Security"]];

export function AccountLinks() {
  const path = usePathname();
  return links.map(([href, label]) => <Link key={href} href={href} aria-current={href === path ? "page" : undefined} className="tab">{label}</Link>);
}
