import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/components/order-view";
import type { listPosts } from "@/lib/blog";
import { mediaUrl } from "@/lib/site";

export function PostList({ posts }: { posts: Awaited<ReturnType<typeof listPosts>> }) {
  return (
    <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <li key={post.slug} className="group relative">
          <div className="relative aspect-16/9 overflow-hidden bg-surface">{post.cover && <Image src={mediaUrl(post.cover.id)} alt="" fill sizes="(min-width: 1024px) 28rem, (min-width: 640px) 45vw, 92vw" className="object-contain p-4" />}</div>
          <h2 className="mt-4 text-xl leading-snug group-hover:text-accent"><Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">{post.title}</Link></h2>
          <p className="mt-2 text-muted">{post.excerpt}</p>
          <p className="mt-2 text-sm text-muted">{post.publishedAt && formatDate(post.publishedAt)}{post.topic && ` in ${post.topic}`}</p>
        </li>
      ))}
    </ul>
  );
}
