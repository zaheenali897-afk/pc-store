import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PostList } from "@/components/post-list";
import { listPosts, listTopics } from "@/lib/blog";

export const metadata: Metadata = { title: "Blog", description: "How gaming hardware works and how to choose it.", alternates: { canonical: "/blog" } };

async function Posts({ searchParams }: Pick<PageProps<"/blog">, "searchParams">) {
  const query = await searchParams;
  const read = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, 100) : "");
  const [q, topic] = [read(query.q), read(query.topic)];
  const [posts, topics] = await Promise.all([listPosts(q, topic), listTopics()]);
  return (
    <>
      <form className="mt-8 flex max-w-lg items-end gap-2">
        <label className="flex-1 text-sm font-medium">Search the blog<input name="q" type="search" defaultValue={q} className="field mt-2 text-base font-normal" /></label>
        <button type="submit" className="button-quiet">Search</button>
      </form>
      {topics.length > 0 && (
        <nav aria-label="Topics" className="mt-6 flex flex-wrap gap-1">
          {["", ...topics].map((item) => <Link key={item} href={item ? `/blog?topic=${encodeURIComponent(item)}` : "/blog"} aria-current={item === topic ? "page" : undefined} className={`flex min-h-11 items-center px-3 ${item === topic ? "bg-surface" : "text-muted hover:text-ink"}`}>{item || "All topics"}</Link>)}
        </nav>
      )}
      <div className="mt-12">{posts.length ? <PostList posts={posts} /> : <p className="text-muted">No articles match.</p>}</div>
    </>
  );
}

export default function BlogPage({ searchParams }: PageProps<"/blog">) {
  return <div className="wrap-page min-h-svh py-12 sm:py-16"><h1 className="text-4xl sm:text-6xl">Blog</h1><Suspense fallback={<p className="mt-5 text-muted" role="status">Loading articles…</p>}><Posts searchParams={searchParams} /></Suspense></div>;
}
