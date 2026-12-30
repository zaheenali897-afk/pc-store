"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="wrap-page py-28">
      <h1 className="text-4xl">This page did not load</h1>
      <p className="mt-5 max-w-prose text-muted">Nothing you entered was lost on our side. Try again, or come back in a minute.</p>
      <button type="button" onClick={reset} className="button-primary mt-8">Try again</button>
    </main>
  );
}
