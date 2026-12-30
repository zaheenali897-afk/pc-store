import type { Metadata } from "next";
import { Suspense } from "react";
import { ListingFallback, ProductListing } from "@/components/listing";

export const metadata: Metadata = { title: "Shop", alternates: { canonical: "/shop" } };

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return <Suspense fallback={<ListingFallback />}><ProductListing searchParams={searchParams} /></Suspense>;
}
