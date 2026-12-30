import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { subscribe } from "@/app/actions/newsletter";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { ProductGrid } from "@/components/product-card";
import { FILM_TEXT } from "@/components/scenes/film-text";
import { PARTS, type SceneModel } from "@/components/scenes/parts";
import { SmoothScroll } from "@/components/scenes/smooth-scroll";
import { Stage } from "@/components/scenes/stage";
import { Stars } from "@/components/stars";
import { getCategories, getFeatured, getRecentReviews } from "@/lib/catalog";
import { getSettings, type Settings } from "@/lib/settings";
import { mediaUrl } from "@/lib/site";

type SceneCopy = Settings["home"]["scenes"][number];

type Side = "left" | "right";

/** Where the text sits on wide screens, so the six products do not line up like a list. */
const RISE = ["lg:bottom-[27svh]", "lg:bottom-[36svh]", "lg:bottom-[21svh]"];

function Poster({ scene, className }: { scene: SceneCopy; className: string }) {
  return (
    <div className={`scene-poster absolute ${className}`}>
      <Image src={scene.imageId ? mediaUrl(scene.imageId) : `/scenes/${scene.model}-apart.webp`} alt="" fill sizes="(min-width: 1024px) 64vw, 100vw" className="object-contain p-4 lg:p-12" />
    </div>
  );
}

function Scene({ scene, side, rise }: { scene: SceneCopy; side: Side; rise: string }) {
  const parts = PARTS[scene.model as SceneModel];
  return (
    <section className="scene" aria-labelledby={`scene-${scene.model}`}>
      <div className="scene-view">
        <Poster scene={scene} className={`inset-x-0 top-0 h-[58%] lg:h-full ${side === "left" ? "lg:right-[36%]" : "lg:left-[36%]"}`} />
        <div className="scene-labels pointer-events-none absolute inset-0 text-sm" aria-hidden="true">
          <svg className="absolute inset-0 size-full">
            {parts.map((part) => <line key={part.mesh} data-line={part.mesh} stroke="var(--muted)" strokeOpacity="0.7" className="opacity-0 transition-opacity duration-300" />)}
          </svg>
          {parts.map((part) => <span key={part.mesh} data-label={part.mesh} className="absolute left-0 top-0 whitespace-nowrap leading-6 opacity-0 transition-opacity duration-300">{part.label}</span>)}
        </div>
        <div className={`wrap-page absolute inset-x-0 bottom-0 pb-10 sm:pb-16 ${rise}`}>
          <div className={`max-w-md ${side === "left" ? "lg:ml-auto" : ""}`}>
          <h2 id={`scene-${scene.model}`} className="text-4xl sm:text-5xl lg:text-6xl">{scene.heading}</h2>
          <p className="mt-4 text-muted sm:text-lg">{scene.body}</p>
          <div className="scene-parts mt-4 text-sm">
            <h3 className="sr-only">Parts shown</h3>
            <ul className="flex flex-wrap gap-x-5 gap-y-1">{parts.map((part) => <li key={part.mesh}>{part.label}</li>)}</ul>
          </div>
          {scene.href && <Link href={scene.href} className="button-quiet mt-6">See what we stock</Link>}
          </div>
        </div>
      </div>
    </section>
  );
}

function FilmPoster({ name, imageId, priority = false }: { name: string; imageId?: string; priority?: boolean }) {
  if (imageId) return <Image src={mediaUrl(imageId)} alt="" fill priority={priority} sizes="100vw" className="object-contain" />;
  const { props: wide } = getImageProps({ src: `/scenes/${name}-wide.webp`, alt: "", width: 1920, height: 1080, sizes: "100vw", priority });
  const { props: tall } = getImageProps({ src: `/scenes/${name}-tall.webp`, alt: "", width: 900, height: 1948, sizes: "100vw", priority });
  return (
    <picture>
      <source media="(max-aspect-ratio: 1/1)" srcSet={tall.srcSet} sizes="100vw" />
      <img {...wide} alt="" className="absolute inset-0 size-full object-cover" />
    </picture>
  );
}

/** One pinned film. The first one opens the page, so it carries the page's headline. */
function FilmScene({ scene, home }: { scene: SceneCopy; home?: Settings["home"] }) {
  const { opening, before = [], apart, labels, after, closing } = FILM_TEXT[scene.model]!;
  const caption = "film-caption text-3xl sm:text-4xl lg:text-5xl";
  const big = "text-[clamp(2.2rem,min(7vw,11svh),6.5rem)] font-bold leading-[0.96]";
  return (
    <section className="film" data-hero={home && ""} data-film={scene.model} aria-label={scene.heading}>
      <div className="film-view">
        <div className="film-cover">
          <div className="scene-poster absolute inset-0"><FilmPoster name={`${scene.model}-film`} imageId={scene.imageId} priority={Boolean(home)} /></div>
          <div data-cue={opening} className="film-opening wrap-page">
            {home ? <h1 className={big}>{home.heading} <span className="block text-accent">{home.headingSecondLine}</span></h1> : <h2 className={big}>{scene.heading}</h2>}
            <p className="mx-auto mt-5 max-w-lg text-muted sm:text-lg">{home ? home.body : scene.body}</p>
            {home && <Link href="/shop" className="button-primary mt-7 min-h-13 px-9 text-lg">Shop Now</Link>}
          </div>
        </div>
        <div className="film-apart"><FilmPoster name={`${scene.model}-layers`} /></div>
        <div className="film-labels pointer-events-none absolute inset-0 text-xs sm:text-sm" aria-hidden="true">
          <svg className="absolute inset-0 size-full">{labels.map(({ parts }) => <line key={parts} data-line={parts} stroke="var(--muted)" strokeOpacity="0.8" opacity="0" />)}</svg>
          {labels.map(({ parts, label }) => <span key={parts} data-label={parts} className="absolute left-0 top-0 whitespace-nowrap leading-6 opacity-0">{label}</span>)}
        </div>
        <div className="film-beats">
          {[...before, apart, ...after].map((beat) => (
            <div key={beat.cue} data-cue={beat.cue} className="film-beat">
              <h2 className={caption}>{beat.heading || scene.heading}</h2>
              <p>{beat.body || scene.body}</p>
              {beat === apart && <ul className="sr-only">{labels.map(({ parts, label }) => <li key={parts}>{label}</li>)}</ul>}
            </div>
          ))}
          <div data-cue={closing.cue} className="film-closing wrap-page">
            <h2 className="text-4xl sm:text-6xl lg:text-7xl">{closing.heading}</h2>
            <Link href={scene.href || "/shop"} className="button-primary mt-7 min-h-13 px-9 text-lg">{closing.button}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [settings, categories, featured, reviews] = await Promise.all([getSettings(), getCategories(), getFeatured(), getRecentReviews()]);
  const { home, promotions, store } = settings;
  const shown = home.scenes.filter((scene) => scene.visible);
  // The graphics card opens the page. The other films come after the featured parts, then the products without a film yet.
  const first = shown.find((scene) => scene.model === "gpu");
  const films = shown.filter((scene) => scene !== first && FILM_TEXT[scene.model]);
  const scenes = shown.filter((scene) => !FILM_TEXT[scene.model]);
  const offers = promotions.items.filter((item) => item.visible);
  const section = "wrap-page mt-24 sm:mt-32";
  const heading = "text-3xl sm:text-5xl";

  return (
    <>
      <SmoothScroll />
      {first ? <Stage><FilmScene scene={first} home={home} /></Stage> : (
        <div className="wrap-page py-20 text-center">
          <h1 className="text-5xl sm:text-7xl">{home.heading} <span className="block text-accent">{home.headingSecondLine}</span></h1>
          <p className="mx-auto mt-5 max-w-lg text-muted sm:text-lg">{home.body}</p>
          <Link href="/shop" className="button-primary mt-7 min-h-13 px-9 text-lg">Shop Now</Link>
        </div>
      )}
        <section className="wrap-page relative pt-24 sm:pt-32" aria-labelledby="categories">
          <h2 id="categories" className={heading}>Shop by category</h2>
          <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {categories.map(({ slug, name, imageId }) => {
              const scene = shown.find((item) => item.href === `/shop/${slug}`);
              const picture = imageId ? mediaUrl(imageId) : scene && `/scenes/${scene.model}-whole.webp`;
              return (
                <li key={slug}>
                  <Link href={`/shop/${slug}`} className="studio group relative block aspect-square overflow-hidden outline-1 -outline-offset-1 outline-line hover:outline-accent sm:aspect-16/10">
                    {picture && <Image src={picture} alt="" fill sizes="(min-width: 1024px) 27rem, 50vw" className="object-contain px-3 pb-10 pt-3 transition-transform duration-500 group-hover:scale-106 sm:px-6 sm:pb-12 sm:pt-5" />}
                    <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-ground/85 px-4 pb-4 pt-10 text-base font-semibold [font-stretch:112%] sm:px-6 sm:pb-5 sm:text-2xl">{name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {(offers.length > 0 || featured.length > 0) && (
          <section className={`${section} relative`} aria-labelledby="featured">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="featured" className={heading}>Featured parts</h2>
              <Link href="/shop" className="text-link flex min-h-11 items-center">See everything</Link>
            </div>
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
            {featured.length > 0 && <div className="mt-10"><ProductGrid products={featured} currency={store.currency} /></div>}
          </section>
        )}

        {films.length + scenes.length > 0 && (
          <div id="inside" className={`${section} relative scroll-mt-24`}>
            <h2 className={heading}>Look inside</h2>
            <p className="mt-4 max-w-prose text-muted sm:text-lg">Scroll to take each product apart. These 3D views are our own. Product names belong to their makers, and the layers inside are simplified.</p>
          </div>
        )}
      {films.map((scene) => <Stage key={scene.model}><FilmScene scene={scene} /></Stage>)}
      <Stage>
        {scenes.map((scene, index) => {
          const side = index % 2 ? "right" : "left";
          return <div key={scene.model} data-scene={scene.model} data-side={side}><Scene scene={scene} side={side} rise={RISE[index % RISE.length]} /></div>;
        })}
      </Stage>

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

      {/* Only real, approved reviews. Until there is one, the section stays away. */}
      {reviews.length > 0 && (
        <section className={section} aria-labelledby="reviews">
          <h2 id="reviews" className={heading}>What buyers say</h2>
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
        </section>
      )}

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
