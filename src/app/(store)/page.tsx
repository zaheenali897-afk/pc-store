import Image from "next/image";
import Link from "next/link";
import { subscribe } from "@/app/actions/newsletter";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { ProductGrid } from "@/components/product-card";
import { PARTS } from "@/components/scenes/parts";
import { Stage } from "@/components/scenes/stage";
import { Stars } from "@/components/stars";
import { getCategories, getFeatured, getRecentReviews } from "@/lib/catalog";
import { getSettings, type Settings } from "@/lib/settings";
import { mediaUrl } from "@/lib/site";

type SceneCopy = Settings["home"]["scenes"][number];

type Side = "left" | "right";

const RISE = ["lg:bottom-[27svh]", "lg:bottom-[36svh]", "lg:bottom-[21svh]"];

function Poster({ scene, view, className, priority }: { scene: SceneCopy; view: "whole" | "apart"; className: string; priority?: boolean }) {
  return (
    <div className={`scene-poster absolute ${className}`}>
      <Image src={scene.imageId ? mediaUrl(scene.imageId) : `/scenes/${scene.model}-${view}.webp`} alt="" fill priority={priority} sizes="(min-width: 1024px) 64vw, 100vw" className="object-contain p-4 lg:p-12" />
    </div>
  );
}

function Scene({ scene, side, rise }: { scene: SceneCopy; side: Side; rise: string }) {
  return (
    <section className="scene" aria-labelledby={`scene-${scene.model}`}>
      <div className="scene-view">
        <Poster scene={scene} view="apart" className={`inset-x-0 top-0 h-[58%] lg:h-full ${side === "left" ? "lg:right-[36%]" : "lg:left-[36%]"}`} />
        <div className="scene-labels pointer-events-none absolute inset-0 text-sm" aria-hidden="true">
          <svg className="absolute inset-0 size-full">
            {PARTS[scene.model].map((part) => <line key={part.mesh} data-line={part.mesh} stroke="var(--muted)" strokeOpacity="0.7" className="opacity-0 transition-opacity duration-300" />)}
          </svg>
          {PARTS[scene.model].map((part) => <span key={part.mesh} data-label={part.mesh} className="absolute left-0 top-0 whitespace-nowrap leading-6 opacity-0 transition-opacity duration-300">{part.label}</span>)}
        </div>
        <div className={`wrap-page absolute inset-x-0 bottom-0 pb-10 sm:pb-16 ${rise}`}>
          <div data-copy className={`max-w-md ${side === "left" ? "lg:ml-auto" : ""}`}>
          <h2 id={`scene-${scene.model}`} className="text-4xl sm:text-5xl lg:text-6xl">{scene.heading}</h2>
          <p className="mt-4 text-muted sm:text-lg">{scene.body}</p>
          <div className="scene-parts mt-4 text-sm">
            <h3 className="sr-only">Parts shown</h3>
            <ul className="flex flex-wrap gap-x-5 gap-y-1">{PARTS[scene.model].map((part) => <li key={part.mesh}>{part.label}</li>)}</ul>
          </div>
          {scene.href && <Link href={scene.href} className="button-quiet mt-6">See what we stock</Link>}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Oversized lettering stands behind the first product. It is the only place on the page that does this. */
function Intro({ home, scene }: { home: Settings["home"]; scene?: SceneCopy }) {
  return (
    <section className="scene-intro relative min-h-svh">
      <div data-type className="absolute inset-x-0 top-0 -z-10 flex h-svh justify-center overflow-x-clip px-4 pt-[28svh] sm:pt-[32svh] lg:pt-[11svh]">
        <h1 className={`hero-type text-balance text-center ${home.heading.length > 34 ? "text-[clamp(3rem,10vw,12rem)]" : "text-[clamp(4.5rem,15vw,19rem)]"}`}>{home.heading}</h1>
      </div>
      {scene && <Poster scene={scene} view="whole" className="inset-x-0 top-[13svh] mx-auto h-svh max-w-[58rem]" priority />}
      <div data-lead className="wrap-page absolute inset-x-0 top-0 flex h-svh flex-col justify-end gap-6 pb-10 sm:pb-12 lg:flex-row lg:items-end lg:justify-between">
        <p className="max-w-md text-muted sm:text-lg">{home.body}</p>
        <Link href="/shop" className="button-primary self-start lg:self-auto">Browse the shop</Link>
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [settings, categories, featured, reviews] = await Promise.all([getSettings(), getCategories(), getFeatured(), getRecentReviews()]);
  const { home, promotions, store } = settings;
  const [first, ...rest] = home.scenes.filter((scene) => scene.visible);
  const offers = promotions.items.filter((item) => item.visible);
  const section = "wrap-page mt-28 sm:mt-40";
  const heading = "text-3xl sm:text-5xl";

  return (
    <>
      <Stage>
        <div data-scene={first?.model} data-side="left">
          <Intro home={home} scene={first} />
          {first && <Scene scene={first} side="left" rise={RISE[0]} />}
        </div>
        {rest.map((scene, index) => {
          const side = index % 2 ? "left" : "right";
          return <div key={scene.model} data-scene={scene.model} data-side={side}><Scene scene={scene} side={side} rise={RISE[(index + 1) % RISE.length]} /></div>;
        })}
      </Stage>
      <p className="wrap-page mt-10 text-sm text-muted">These 3D views are our own. Product names belong to their makers, and the layers inside are simplified.</p>

      <section className={section} aria-labelledby="categories">
        <h2 id="categories" className={heading}>Pick a part</h2>
        <ul className="mt-10 border-t border-line">
          {categories.map((category) => (
            <li key={category.slug} className="border-b border-line">
              <Link href={`/shop/${category.slug}`} className="group flex min-h-20 flex-wrap items-center justify-between gap-x-10 py-4 hover:bg-surface sm:px-4">
                <span className="text-2xl font-semibold [font-stretch:112%] group-hover:text-accent sm:text-3xl">{category.name}</span>
                {category.description && <span className="max-w-md text-muted">{category.description}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {home.reasons.length > 0 && (
        <section className={`${section} grid gap-10 lg:grid-cols-[1fr_1.4fr]`} aria-labelledby="reasons">
          <h2 id="reasons" className={heading}>{home.reasonsHeading}</h2>
          <dl className="space-y-9">
            {home.reasons.map((reason) => (
              <div key={reason.title}>
                <dt className="text-xl font-semibold">{reason.title}</dt>
                <dd className="mt-2 max-w-prose text-muted">{reason.body}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {(offers.length > 0 || featured.length > 0) && (
        <section className={section} aria-labelledby="featured">
          <h2 id="featured" className={heading}>On the bench now</h2>
          {offers.map((offer) => (
            <div key={offer.title} className="cut relative mt-10 grid bg-surface lg:grid-cols-2">
              <div className="p-8 sm:p-12">
                <h3 className="text-2xl sm:text-4xl">{offer.title}</h3>
                <p className="mt-4 max-w-prose text-muted">{offer.body}</p>
                {offer.href && <Link href={offer.href} className="button-primary mt-7">{offer.linkLabel || "See the offer"}</Link>}
              </div>
              {offer.imageId && <div className="relative min-h-64"><Image src={mediaUrl(offer.imageId)} alt="" fill sizes="(min-width: 1024px) 42rem, 92vw" className="object-cover" /></div>}
            </div>
          ))}
          {featured.length > 0 && <div className="mt-12"><ProductGrid products={featured} currency={store.currency} /></div>}
        </section>
      )}

      <section className={section} aria-labelledby="reviews">
        <h2 id="reviews" className={heading}>What buyers say</h2>
        {reviews.length > 0 ? (
          <ul className="mt-10 grid gap-10 lg:grid-cols-3">
            {reviews.map((review) => (
              <li key={review.id}>
                <Stars average={review.rating} />
                <h3 className="mt-3 text-lg">{review.title}</h3>
                <p className="mt-2 line-clamp-5 text-muted">{review.body}</p>
                <p className="mt-3 text-sm">{review.authorName} on <Link href={`/products/${review.product.slug}`} className="text-link">{review.product.name}</Link></p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 max-w-prose text-muted">No reviews yet. They appear here once customers have received their orders and written about them.</p>
        )}
      </section>

      <section className={`${section} grid items-end gap-8 lg:grid-cols-2`} aria-labelledby="newsletter">
        <div>
          <h2 id="newsletter" className={heading}>{home.newsletterHeading}</h2>
          <p className="mt-4 text-muted">{home.newsletterBody}</p>
        </div>
        <ActionForm action={subscribe} className="flex flex-wrap items-end gap-3">
          <Field label="Email" name="email" type="email" autoComplete="email" required className="min-w-60 flex-1" />
          <SubmitButton>Subscribe</SubmitButton>
        </ActionForm>
      </section>
    </>
  );
}
