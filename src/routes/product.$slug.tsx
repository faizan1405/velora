import { lazy, Suspense, useState } from "react";
import { createFileRoute, notFound, Link, ClientOnly } from "@tanstack/react-router";
import { Box, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { getProduct, products, formatINR } from "@/lib/products";
import { ORDER, details } from "@/lib/product-details";
import { useCart } from "@/lib/cart-store";
import { VButton } from "@/components/velora/VButton";
import { ProductCard } from "@/components/velora/ProductCard";
import { Footer } from "@/components/velora/Footer";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const ProductViewer = lazy(() => import("@/components/three/ProductViewer"));

export const Route = createFileRoute("/product/$slug")({
  loader: ({ params }) => {
    const product = getProduct(params.slug);
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => {
    const p = loaderData?.product;
    const title = p ? `${p.name} | Velora` : "Velora";
    const desc = p ? `${p.short} ${p.size}, ${formatINR(p.price)}.` : "Velora skincare.";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="disp text-5xl">We couldn't find that formula.</h1>
      <Link to="/shop" className="text-lg font-semibold underline underline-offset-4">
        See all six formulas
      </Link>
    </main>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { product: p } = Route.useLoaderData();
  const add = useCart((s) => s.add);
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState<number>(p.has3d ? -1 : 0);
  const d = details[p.slug]!;
  const bundle = [p, ...d.pairs.map((x) => getProduct(x)!)];
  const others = products.filter((x) => !bundle.some((b) => b.slug === x.slug));
  const bundleTotal = bundle.reduce((a, x) => a + x.price, 0);

  return (
    <main key={p.slug}>
      <section className="grid md:grid-cols-[1.15fr_1fr]" style={{ background: d.tone }}>
        <div className="relative h-[78svh] overflow-hidden md:sticky md:top-0 md:h-[100svh]">
          {active === -1 ? (
            <ClientOnly
              fallback={<img src={p.img} alt={p.name} className="h-full w-full object-cover" />}
            >
              <Suspense fallback={null}>
                <ProductViewer />
              </Suspense>
            </ClientOnly>
          ) : (
            <img
              src={p.gallery[active]}
              alt={p.name}
              width={896}
              height={1152}
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-x-0 bottom-5 flex justify-center gap-2 px-4">
            {p.has3d && (
              <button
                type="button"
                onClick={() => setActive(-1)}
                aria-label="Turn the bottle in 3D"
                aria-pressed={active === -1}
                className="thumb"
              >
                <Box />
              </button>
            )}
            {p.gallery.map((g, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Photo ${i + 1}`}
                aria-pressed={active === i}
                className="thumb"
              >
                <img src={g} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </div>

        <div className="px-[5vw] pb-16 pt-10 md:px-[4vw] md:pt-[clamp(6.5rem,17svh,10rem)]">
          <h1 className="disp text-[clamp(3.2rem,6vw,6.4rem)]">{p.name}</h1>
          <p className="mt-5 max-w-[38ch] text-xl leading-snug">{p.short}</p>
          <p className="mt-6 flex items-baseline gap-4">
            <span className="disp text-5xl">{formatINR(p.price)}</span>
            <span className="text-lg">{p.size.toLowerCase()}</span>
          </p>
          <div className="mt-6 flex max-w-md items-stretch gap-3">
            <div className="stepper">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                <Minus />
              </button>
              <span aria-live="polite">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => q + 1)}
              >
                <Plus />
              </button>
            </div>
            <VButton
              className="flex-1"
              onClick={() => {
                add(p.slug, qty);
                toast.success(`${p.name} added to your bag`);
              }}
            >
              Add to bag
            </VButton>
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-lg font-semibold">
            {p.benefits.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <p className="mt-4">Free shipping across India over ₹2,000.</p>

          <Accordion type="single" collapsible defaultValue="description" className="mt-8">
            {[
              {
                v: "description",
                t: "What it does",
                c: p.description,
              },
              { v: "ingredients", t: "Ingredients", c: p.ingredients },
              {
                v: "shipping",
                t: "Shipping",
                c: "Free across India on orders over ₹2,000. Dispatched within 24 hours.",
              },
              {
                v: "returns",
                t: "Returns",
                c: "Not right for your skin? Return it within 30 days, even if opened.",
              },
            ].map((s) => (
              <AccordionItem key={s.v} value={s.v} className="border-ink/25">
                <AccordionTrigger className="py-4 text-xl font-bold hover:no-underline">
                  {s.t}
                </AccordionTrigger>
                <AccordionContent className="max-w-[54ch] text-lg leading-snug">
                  {s.c}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section
        className="px-[5vw] py-20 text-white md:py-28"
        style={{ background: `linear-gradient(150deg, ${d.deep[0]}, ${d.deep[1]})` }}
      >
        <h2
          className={`disp max-w-[14ch] text-[clamp(2.9rem,7vw,7.6rem)] ${d.dark ? "text-white" : "text-ink"}`}
        >
          {d.headline}
        </h2>
        <ul className="mt-12 grid gap-3 md:mt-16 md:auto-cols-fr md:grid-flow-col">
          {d.keys.map((k) => (
            <li
              key={k.name}
              className="flex flex-col justify-between gap-10 rounded-[2rem_2rem_2rem_.6rem] bg-white p-6 text-ink md:min-h-[17rem] md:p-7"
            >
              <h3 className="disp text-[clamp(1.9rem,2.5vw,2.6rem)]">{k.name}</h3>
              <p className="text-lg leading-snug">{k.line}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid md:min-h-[92svh] md:grid-cols-2">
        <div className="relative h-[62svh] overflow-hidden md:h-auto">
          <img
            src={p.gallery[1]}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
        <div
          className="flex flex-col justify-center px-[5vw] py-16 md:px-[4.5vw]"
          style={{ background: d.tone }}
        >
          <h2 className="disp text-[clamp(2.6rem,5vw,5rem)]">How to use it</h2>
          <ol className="mt-8 space-y-5">
            {d.steps.map((t, i) => (
              <li key={t} className="grid grid-cols-[2.6rem_1fr] items-baseline gap-2">
                <span className="disp text-4xl">{i + 1}</span>
                <span className="max-w-[34ch] text-xl leading-snug">{t}</span>
              </li>
            ))}
          </ol>
          {d.note && (
            <p className="mt-8 max-w-[46ch] rounded-[1.4rem_1.4rem_1.4rem_.4rem] bg-white/70 p-5 text-lg leading-snug">
              {d.note}
            </p>
          )}
          <nav aria-label="Where it goes in your ritual" className="mt-10">
            <p className="text-lg font-semibold">Where it goes in your ritual</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {ORDER.map((slug) => {
                const o = getProduct(slug)!;
                return (
                  <Link
                    key={slug}
                    to="/product/$slug"
                    params={{ slug }}
                    aria-current={slug === p.slug ? "page" : undefined}
                    className="order-chip"
                  >
                    {o.category}
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>
      </section>

      <section className="bg-ink px-[5vw] py-20 text-white md:py-24">
        <div className="grid items-end gap-10 md:grid-cols-[1fr_1.3fr]">
          <div>
            <h2 className="disp text-[clamp(2.6rem,5vw,5rem)]">Goes well together</h2>
            <p className="disp mt-6 text-4xl">{formatINR(bundleTotal)}</p>
            <VButton
              variant="light"
              className="mt-5"
              onClick={() => {
                bundle.forEach((b) => add(b.slug, 1));
                toast.success("All three are in your bag");
              }}
            >
              Add all three
            </VButton>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {bundle.map((b) => (
              <Link key={b.slug} to="/product/$slug" params={{ slug: b.slug }} className="block">
                <img
                  src={b.img}
                  alt=""
                  loading="lazy"
                  className="aspect-[3/4] w-full rounded-[1.5rem_1.5rem_1.5rem_.45rem] object-cover"
                />
                <p className="mt-3 text-lg font-semibold leading-tight">{b.name}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="px-[5vw] py-20 md:py-28">
        <h2 className="disp text-[clamp(2.6rem,5vw,5rem)]">The rest of the ritual</h2>
        <div className="mt-10 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {others.slice(0, 3).map((o) => (
            <ProductCard key={o.slug} p={o} />
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
