import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingFallback, ProductListing } from "@/components/listing";
import { getCategories } from "@/lib/catalog";

export async function generateStaticParams() {
  return (await getCategories()).map(({ slug }) => ({ category: slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[category]">): Promise<Metadata> {
  const slug = (await params).category;
  const category = (await getCategories()).find((item) => item.slug === slug);
  return category ? { title: category.name, description: category.description || undefined, alternates: { canonical: `/shop/${slug}` } } : {};
}

export default function CategoryPage({ params, searchParams }: PageProps<"/shop/[category]">) {
  return <Suspense fallback={<ListingFallback />}><ProductListing category={params} searchParams={searchParams} /></Suspense>;
}
