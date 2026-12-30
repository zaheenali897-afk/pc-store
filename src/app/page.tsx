import { getCategories } from "@/lib/categories";

export default async function HomePage() {
  const categories = await getCategories();

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-3xl font-semibold">PC store</h1>
      <p className="mt-3 text-neutral-700">
        This site is being built. The design comes in the next step.
      </p>
      <h2 className="mt-10 text-xl font-semibold">Planned categories</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {categories.map((category) => (
          <li key={category.slug} className="rounded border border-neutral-300 px-4 py-3">
            {category.name}
          </li>
        ))}
      </ul>
    </main>
  );
}
