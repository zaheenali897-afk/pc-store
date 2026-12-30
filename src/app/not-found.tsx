import Link from "next/link";

export default function NotFound() {
  return (
    <main className="lit min-h-svh"><div className="wrap-page py-28">
      <h1 className="text-4xl sm:text-6xl">This page isn’t here</h1>
      <p className="mt-5 max-w-prose text-muted">It may have moved, or the address has a typing mistake.</p>
      <p className="mt-8 flex flex-wrap gap-3">
        <Link href="/shop" className="button-primary">Browse the shop</Link>
        <Link href="/" className="button-quiet">Go to the home page</Link>
      </p>
    </div></main>
  );
}
