import Link from "next/link";
import { Brand } from "@/components/site-header";
import { getCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

function Links({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  if (links.length === 0) return null;
  return (
    <nav aria-label={title}>
      <h2 className="text-base">{title}</h2>
      <ul className="mt-3 text-muted">
        {links.map((link) => (
          <li key={link.href}><Link href={link.href} className="inline-flex min-h-11 items-center hover:text-ink sm:min-h-9">{link.label}</Link></li>
        ))}
      </ul>
    </nav>
  );
}

export async function SiteFooter() {
  const [{ store, navigation }, categories] = await Promise.all([getSettings(), getCategories()]);
  return (
    <footer className="mt-28 border-t border-line pb-[env(safe-area-inset-bottom)]">
      <div className="wrap-page grid grid-cols-2 gap-10 py-14 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="col-span-2 max-w-xs lg:col-span-1">
          <Brand />
          <p className="mt-4 text-muted">{navigation.footerText}</p>
          {[store.email, store.phone, store.address].filter(Boolean).map((line) => <p key={line} className="mt-2 whitespace-pre-line text-muted">{line}</p>)}
        </div>
        <Links title="Shop" links={categories.map((category) => ({ label: category.name, href: `/shop/${category.slug}` }))} />
        <Links title="Help" links={navigation.footer} />
        <Links title="Follow us" links={navigation.social} />
      </div>
    </footer>
  );
}
