import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { products } from "@/lib/products";
import { ProductCard } from "@/components/velora/ProductCard";
import { Footer } from "@/components/velora/Footer";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title: "Shop all six formulas | Velora" },
      {
        name: "description",
        content:
          "Serum, cleanser, moisturiser, essence, night cream and SPF 50: the complete Velora skincare ritual.",
      },
      { property: "og:title", content: "Shop all six formulas | Velora" },
      {
        property: "og:description",
        content: "Six formulas built around the Velora Radiance Serum.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Shop,
});

function Shop() {
  const cats = ["All", ...Array.from(new Set(products.map((p) => p.category)))];
  const [cat, setCat] = useState("All");
  const list = cat === "All" ? products : products.filter((p) => p.category === cat);
  return (
    <main>
      <section className="page bg-[linear-gradient(#ffd9c4,#fff_34rem)] px-[5vw] pb-28">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <h1 className="disp text-[clamp(3.2rem,8vw,8.5rem)]">Six formulas</h1>
          <div className="chips" role="group" aria-label="Filter by step">
            {cats.map((c) => (
              <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <ProductCard key={p.slug} p={p} />
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
