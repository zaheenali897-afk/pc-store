import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { Icon } from "@/components/icons";
import { Brand } from "@/components/site-header";
import { SETTINGS } from "@/lib/admin/fields";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const settings = (keys: (keyof typeof SETTINGS)[]) => keys.map((key) => [`/admin/settings/${key}`, SETTINGS[key].title]);
const menu = [
  { title: "Selling", links: [["/admin", "Overview"], ["/admin/orders", "Orders"], ["/admin/products", "Products"], ["/admin/categories", "Categories"], ["/admin/brands", "Brands"], ["/admin/coupons", "Discount codes"]] },
  { title: "People", links: [["/admin/customers", "Customers"], ["/admin/reviews", "Reviews"], ["/admin/subscribers", "Newsletter"]] },
  { title: "Content", links: [...settings(["home", "promotions", "navigation", "pages"]), ["/admin/blog", "Blog"], ["/admin/media", "Media library"]] },
  { title: "Settings", links: [...settings(["store", "theme", "shipping", "tax", "payments", "seo"]), ["/admin/outbox", "Unsent emails"], ["/admin/activity", "Activity"]] },
];

function Menu() {
  return (
    <nav aria-label="Admin" className="space-y-6">
      {menu.map((group) => (
        <div key={group.title}>
          <h2 className="px-3 text-sm text-muted">{group.title}</h2>
          <ul className="mt-1">{group.links.map(([href, label]) => <li key={href}><a href={href} className="flex min-h-11 items-center px-3 hover:bg-surface lg:min-h-9">{label}</a></li>)}</ul>
        </div>
      ))}
      <div className="border-t border-line pt-4">
        <Link href="/" className="flex min-h-11 items-center px-3 hover:bg-surface">View the store</Link>
        <form action={logout}><button type="submit" className="flex min-h-11 w-full items-center px-3 hover:bg-surface">Log out</button></form>
      </div>
    </nav>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr]">
      <header className="flex h-16 items-center justify-between border-b border-line px-5 lg:hidden">
        <Brand />
        <details className="relative">
          <summary className="grid size-11 list-none place-items-center" aria-label="Admin menu"><Icon name="menu" /></summary>
          <div className="absolute right-0 top-full z-20 max-h-[80dvh] w-72 overflow-y-auto bg-raised p-4"><Menu /></div>
        </details>
      </header>
      <aside className="sticky top-0 hidden h-dvh overflow-y-auto border-r border-line p-4 lg:block">
        <div className="mb-6 px-3"><Brand /></div>
        <Menu />
      </aside>
      <main id="main" className="min-w-0 px-5 py-8 sm:px-10 lg:py-10">{children}</main>
    </div>
  );
}
