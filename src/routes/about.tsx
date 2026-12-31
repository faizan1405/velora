import { createFileRoute, Link } from "@tanstack/react-router";
import { Footer } from "@/components/velora/Footer";
import { vbutton } from "@/components/velora/VButton";
import { editorial } from "@/lib/products";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Velora" },
      {
        name: "description",
        content: "Velora makes fewer, better skincare formulas for real skin and real routines.",
      },
      { property: "og:title", content: "About Velora" },
      {
        property: "og:description",
        content: "Fewer, better formulas for real skin and real routines.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

function About() {
  return (
    <main>
      <section className="grid bg-[#ffbdd0] md:min-h-[100svh] md:grid-cols-2">
        <div className="page flex flex-col justify-end px-[5vw] pb-12 md:pb-16">
          <h1 className="disp text-[clamp(3.4rem,8vw,8.8rem)]">
            Six is
            <br />
            enough
          </h1>
          <p className="mt-6 max-w-[36ch] text-xl leading-snug">
            Velora began with one question: what if every drop in the bottle had a reason to be
            there?
          </p>
        </div>
        <div className="relative h-[70svh] md:h-auto">
          <img
            src={editorial.edPortrait}
            alt="Portrait of a woman with glowing skin, eyes closed"
            width={1024}
            height={1280}
            className="absolute inset-0 h-full w-full object-cover object-[50%_25%]"
          />
        </div>
      </section>
      <section className="relative">
        <img
          src={editorial.edVanity}
          alt="Stone basin and folded towel in warm evening light"
          width={1280}
          height={1024}
          loading="lazy"
          className="h-[62svh] w-full object-cover md:h-[92svh]"
        />
        <div className="bg-[#ffb545] px-[5vw] py-12 md:absolute md:bottom-[5vw] md:left-[5vw] md:max-w-[34rem] md:rounded-[2.25rem_2.25rem_2.25rem_.6rem] md:px-10 md:py-10">
          <p className="text-xl leading-snug">
            We work with formulators on a short routine. The serum comes first, and everything else
            is there to support it. No fillers, no fragrance. Just skin that looks and feels like
            yours on its best day.
          </p>
          <Link to="/shop" className={vbutton({ className: "mt-6" })}>
            See all six formulas
          </Link>
        </div>
      </section>
      <Footer />
    </main>
  );
}
