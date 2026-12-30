import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-3">
        <Link href="/" className="underline">
          Go to the home page
        </Link>
      </p>
    </main>
  );
}
