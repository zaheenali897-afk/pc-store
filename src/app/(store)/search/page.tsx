import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingFallback, ProductListing } from "@/components/listing";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return <Suspense fallback={<ListingFallback />}><ProductListing searchParams={searchParams} search /></Suspense>;
}
