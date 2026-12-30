import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Markdown from "react-markdown";
import { formatDate } from "@/components/order-view";
import { PostList } from "@/components/post-list";
import { getPost } from "@/lib/blog";
import { mediaUrl, siteUrl } from "@/lib/site";

type Props = PageProps<"/blog/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};
  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: "article", publishedTime: post.publishedAt?.toISOString(), ...(post.cover && { images: [mediaUrl(post.cover.id)] }) },
  };
}

async function Article({ params }: Pick<Props, "params">) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  const url = `${siteUrl()}/blog/${post.slug}`;
  const data = { "@context": "https://schema.org", "@type": "Article", headline: post.title, description: post.excerpt, datePublished: post.publishedAt, dateModified: post.updatedAt, url, ...(post.cover && { image: siteUrl() + mediaUrl(post.cover.id) }) };
  const share = [
    ["X", `https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(post.title)}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`],
    ["Reddit", `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(post.title)}`],
    ["Email", `mailto:?subject=${encodeURIComponent(post.title)}&body=${encodeURIComponent(url)}`],
  ];
  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      <h1 className="mx-auto max-w-3xl text-4xl sm:text-5xl">{post.title}</h1>
      <p className="mx-auto mt-5 max-w-3xl text-muted">{post.publishedAt && formatDate(post.publishedAt)}{post.topic && ` in ${post.topic}`}</p>
      {post.cover && <Image src={mediaUrl(post.cover.id)} alt={post.cover.alt} width={post.cover.width} height={post.cover.height} priority sizes="(min-width: 1344px) 80rem, 100vw" className="mt-10 max-h-[32rem] w-full studio object-contain p-6 sm:p-10" />}
      {/* Raw HTML in the text is ignored, so an article cannot run scripts. */}
      <div className="prose mx-auto mt-12 max-w-3xl"><Markdown>{post.body}</Markdown></div>
      <nav aria-label="Share" className="mx-auto mt-12 flex max-w-3xl flex-wrap items-center gap-x-5"><span className="text-muted">Share</span>{share.map(([label, href]) => <a key={label} href={href} rel="noopener" className="flex min-h-11 items-center text-link">{label}</a>)}</nav>
      {post.related.length > 0 && <section className="mt-20"><h2 className="mb-10 text-3xl">Keep reading</h2><PostList posts={post.related} /></section>}
    </article>
  );
}

export default function PostPage({ params }: Props) {
  return <div className="wrap-page min-h-svh py-12 sm:py-16"><Suspense fallback={<p role="status">Loading article…</p>}><Article params={params} /></Suspense></div>;
}
