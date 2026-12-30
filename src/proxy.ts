import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";

const exists: Record<string, (slug: string) => Promise<number>> = {
  products: (slug) => db.product.count({ where: { slug, active: true } }),
  shop: (slug) => db.category.count({ where: { slug } }),
  blog: (slug) => db.post.count({ where: { slug, published: true } }),
};

/**
 * Pages start streaming before their data is known, so a real 404 or login redirect has to be sent here.
 * This is only about status codes: every page and action checks permissions again on its own.
 */
export async function proxy(request: NextRequest) {
  const [, section, slug] = request.nextUrl.pathname.split("/");
  if (section in exists) {
    // An address that leads nowhere gives the normal 404 page.
    return (await exists[section](decodeURIComponent(slug))) ? NextResponse.next() : NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
  }
  return getSessionCookie(request) ? NextResponse.next() : NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/account/:path*", "/admin/:path*", { source: "/(products|shop|blog)/:slug", missing: [{ type: "header", key: "next-router-prefetch" }] }],
};
