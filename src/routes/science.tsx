import { createFileRoute, Link } from "@tanstack/react-router";
import { Footer } from "@/components/velora/Footer";
import { vbutton } from "@/components/velora/VButton";
import { editorial } from "@/lib/products";

export const Route = createFileRoute("/science")({
  head: () => ({
    meta: [
      { title: "The four actives | Velora" },
      {
        name: "description",
        content:
          "What is in Velora Radiance Serum, how much of it, and what each active does: vitamin C, niacinamide, hyaluronic complex and peptides.",
      },
      { property: "og:title", content: "The four actives | Velora" },
      {
        property: "og:description",
        content: "What is in the serum, how much of it, and what each one does.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Science,
});

const ACTIVES = [
  {
    pct: "10%",
    name: "Vitamin C",
    bg: "linear-gradient(160deg,#ff6a13,#ffb545)",
    inci: "3-O-Ethyl Ascorbic Acid",
    body: "An ethylated form that dissolves in both oil and water. It stays stable in the bottle and gentle on the skin, and brightens dull, uneven tone.",
  },
  {
    pct: "5%",
    name: "Niacinamide",
    bg: "linear-gradient(160deg,#8d77ea,#dccfff)",
    inci: "Niacinamide",
    body: "Also called vitamin B3. It refines the look of pores, evens tone and supports a calmer, stronger barrier.",
  },
  {
    pct: "2%",
    name: "Hyaluronic complex",
    bg: "linear-gradient(160deg,#3aa6de,#c2eefb)",
    inci: "Sodium Hyaluronate",
    body: "Three molecular weights that hold water at different depths, for cushioned, plumped-looking skin.",
  },
  {
    pct: "2×",
    name: "Peptides",
    bg: "linear-gradient(160deg,#ea4583,#ffbdd0)",
    inci: "Palmitoyl Tripeptide-1, Palmitoyl Tetrapeptide-7",
    body: "Two signal peptides that support the look of firmness and elasticity over time.",
  },
];

function Science() {
  return (
    <main>
      <section className="page relative overflow-hidden px-[5vw] pb-16 md:flex md:min-h-[82svh] md:items-end md:pb-20">
        <img
          src={editorial.texture}
          alt=""
          width={1024}
          height={1280}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(rgb(58_18_48/.25),rgb(58_18_48/.72))]" />
        <h1 className="disp relative text-[clamp(3.4rem,9.6vw,10.5rem)] text-white">
          What's in it,
          <br />
          and how much
        </h1>
      </section>
      {ACTIVES.map((a) => (
        <section
          key={a.name}
          className="grid items-center gap-x-[5vw] gap-y-4 px-[5vw] py-14 md:min-h-[62svh] md:grid-cols-[1.1fr_1fr]"
          style={{ background: a.bg }}
        >
          <p className="disp text-[clamp(8rem,27vw,27rem)] leading-[0.75] text-white">{a.pct}</p>
          <div>
            <h2 className="disp text-[clamp(2.6rem,5vw,5rem)]">{a.name}</h2>
            <p className="mt-4 max-w-[42ch] text-xl leading-snug">{a.body}</p>
            <p className="mt-4 text-lg">On the label: {a.inci}</p>
          </div>
        </section>
      ))}
      <section className="px-[5vw] py-24 md:py-32">
        <h2 className="disp max-w-[15ch] text-[clamp(2.8rem,6.6vw,7rem)]">
          All four are in the Radiance Serum
        </h2>
        <p className="mt-6 max-w-[52ch] text-xl leading-snug">
          Every Velora formula is made without added fragrance, parabens, sulphates or mineral oil.
        </p>
        <Link
          to="/product/$slug"
          params={{ slug: "radiance-serum" }}
          className={vbutton({ className: "mt-8" })}
        >
          See the serum
        </Link>
      </section>
      <Footer />
    </main>
  );
}
