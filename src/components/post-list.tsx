import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/components/order-view";
import type { listPosts } from "@/lib/blog";
import { mediaUrl } from "@/lib/site";

export function PostList({ posts }: { posts: Awaited<ReturnType<typeof listPosts>> }) {
  return (
    <ul className="grid gap-6 sm:auto-rows-fr sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <li key={post.slug} className="group relative flex flex-col bg-surface outline-1 -outline-offset-1 outline-line hover:outline-accent">
          <div className="relative aspect-16/9 overflow-hidden studio">{post.cover && <Image src={mediaUrl(post.cover.id)} alt="" fill sizes="(min-width: 1024px) 28rem, (min-width: 640px) 45vw, 92vw" className="object-contain p-5 transition-transform duration-500 group-hover:scale-106" />}</div>
          <div className="flex flex-1 flex-col p-5 sm:p-6">
          <h2 className="text-xl leading-snug"><Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">{post.title}</Link></h2>
          <p className="mt-2 text-muted">{post.excerpt}</p>
          <p className="mt-auto pt-5 text-sm text-muted">{post.publishedAt && formatDate(post.publishedAt)}{post.topic && ` in ${post.topic}`}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
