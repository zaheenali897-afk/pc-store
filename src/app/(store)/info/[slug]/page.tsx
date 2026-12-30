import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Markdown from "react-markdown";
import { getSettings } from "@/lib/settings";

type Props = PageProps<"/info/[slug]">;

async function findPage(params: Props["params"]) {
  const [{ slug }, { pages }] = await Promise.all([params, getSettings()]);
  return pages.items.find((page) => page.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await findPage(params);
  return page ? { title: page.title, robots: page.body ? undefined : { index: false } } : {};
}

async function Page({ params }: Pick<Props, "params">) {
  const page = (await findPage(params)) ?? notFound();
  return (
    <>
      <h1 className="text-4xl sm:text-6xl">{page.title}</h1>
      <div className="prose mt-10">{page.body ? <Markdown>{page.body}</Markdown> : <p>The store has not written this page yet.</p>}</div>
    </>
  );
}

export default function InfoPage({ params }: Props) {
  return <div className="wrap-page min-h-[70svh] py-12 sm:py-16"><Suspense><Page params={params} /></Suspense></div>;
}
