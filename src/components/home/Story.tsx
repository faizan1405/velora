import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { DROP_X, INITIAL, LAND_X, S, anchors, hasWebGL, sceneBus, smooth } from "@/lib/story";
import { useUI } from "@/lib/ui-store";
import { useCart } from "@/lib/cart-store";
import { lenisStore } from "@/lib/lenis";
import { formatINR, getProduct } from "@/lib/products";
import { VButton } from "@/components/velora/VButton";
import type { Quality } from "@/components/three/SerumBottle";

const Experience = lazy(() => import("@/components/three/Experience"));

export const ACTIVES = [
  {
    pct: "10%",
    name: "Vitamin C",
    line: "Brightens dull, uneven skin. A stabilised form, so it stays gentle and doesn't turn in the bottle.",
  },
  {
    pct: "5%",
    name: "Niacinamide",
    line: "Refines the look of pores and calms uneven tone, while it helps your barrier hold up.",
  },
  {
    pct: "2%",
    name: "Hyaluronic complex",
    line: "Three weights of the same molecule, to hold water at the surface and further down.",
  },
  {
    pct: "2×",
    name: "Peptides",
    line: "Two signal peptides that support the look of firm, springy skin over time.",
  },
] as const;

const PARTS = [
  ["Dropper bulb", "Soft enough for one careful drop."],
  ["Metal collar", "Closes tight between uses."],
  ["Glass pipette", "Reaches the last few millilitres."],
  ["Clear glass", "You can always see how much is left."],
  ["The serum", "30 ml, for morning and evening."],
] as const;

class SceneBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

type Shot = Partial<
  Pick<
    typeof INITIAL,
    | "camX"
    | "camY"
    | "camZ"
    | "tgtX"
    | "tgtY"
    | "bX"
    | "bY"
    | "bRotX"
    | "bRotY"
    | "bRotZ"
    | "bScale"
  >
>;

export function Story() {
  const wrap = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<null | {
    mobile: boolean;
    quality: Quality;
    still: boolean;
    webgl: boolean;
  }>(null);
  const [active, setActive] = useState(true);
  const buyActive = useUI((s) => s.buyActive);
  const add = useCart((s) => s.add);
  const [qty, setQty] = useState(1);
  const serum = getProduct("radiance-serum")!;

  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 820px)");
    const pick = () =>
      setMode({
        mobile: narrow.matches,
        quality: (navigator.hardwareConcurrency ?? 8) <= 4 ? "low" : "high",
        still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        webgl: hasWebGL(),
      });
    pick();
    narrow.addEventListener("change", pick);
    const io = new IntersectionObserver(([e]) => setActive(!!e?.isIntersecting), {
      rootMargin: "10% 0px",
    });
    io.observe(wrap.current!);
    return () => {
      narrow.removeEventListener("change", pick);
      io.disconnect();
    };
  }, []);

  /* ---------------- Master timeline: the journey of one drop ---------------- */
  useEffect(() => {
    if (!mode || !wrap.current || !stage.current) return;
    const m = mode.mobile;
    const X = (desk: number, mob: number) => (m ? mob : desk);
    // squarer windows leave less room beside the copy, so the product steps back
    const tight = m
      ? 0
      : Math.min(1, Math.max(0, (1.72 - window.innerWidth / window.innerHeight) / 0.4));
    const base: Required<Shot> = {
      camX: 0,
      camY: X(0.55, 0.5),
      camZ: X(7.7 + tight * 2.3, 12.6),
      tgtX: 0,
      tgtY: X(0.06 - tight * 0.55, -0.8),
      bX: X(0.35, 0),
      bY: 0,
      bRotX: 0.05,
      bRotY: -0.28,
      bRotZ: X(-0.1, -0.08),
      bScale: 1,
    };
    Object.assign(S, INITIAL, base);
    const light = gsap.to(S, {
      intro: 1,
      duration: 1.4,
      ease: "power2.out",
      onUpdate: () => sceneBus.invalidate(),
    });
    if (mode.still)
      return () => {
        light.kill();
      };

    gsap.registerPlugin(ScrollTrigger);
    const st = stage.current;
    const labels = [...st.querySelectorAll<HTMLElement>(".part")];
    const lines = [...st.querySelectorAll<SVGLineElement>(".part-line")];
    const dots = [...st.querySelectorAll<SVGCircleElement>(".part-dot")];
    let shown = false;
    // leader lines follow the real 3D parts
    const trace = () => {
      const e = S.explode;
      if (e < 0.02) {
        if (shown)
          [...labels, ...lines, ...dots].forEach((n) => {
            n.style.opacity = "0";
          });
        shown = false;
        return;
      }
      shown = true;
      const top = st.getBoundingClientRect().top;
      const rects = labels.map((l) => l.getBoundingClientRect());
      const at = Math.min(4, Math.max(0, Math.floor(((S.progress - 0.695) / 0.105) * 5)));
      labels.forEach((l, i) => {
        const o = m
          ? i === at
            ? smooth(e, 0.6, 0.95)
            : 0
          : smooth(e, 0.35 + i * 0.09, 0.62 + i * 0.09);
        l.style.opacity = String(o);
        const a = anchors[i];
        if (!a) return;
        dots[i]!.setAttribute("cx", String(a.x));
        dots[i]!.setAttribute("cy", String(a.y));
        dots[i]!.style.opacity = String(o);
        if (m) return;
        const r = rects[i]!;
        const ln = lines[i]!;
        ln.setAttribute("x1", String(a.x));
        ln.setAttribute("y1", String(a.y));
        ln.setAttribute("x2", String(a.x + (r.left - 14 - a.x) * o));
        ln.setAttribute("y2", String(a.y + (r.top - top + 15 - a.y) * o));
        ln.style.opacity = String(o);
      });
    };
    gsap.ticker.add(trace);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: () => sceneBus.invalidate(),
        scrollTrigger: {
          trigger: wrap.current,
          start: "top top",
          end: "bottom bottom",
          scrub: m ? 0.6 : 0.9,
          onUpdate: (self) => {
            S.progress = self.progress;
            const buy = self.progress > 0.885;
            if (buy !== useUI.getState().buyActive) useUI.getState().set({ buyActive: buy });
          },
        },
      });
      // Shots are sequential; each carries the full composition so two shots
      // never fight over the same property.
      let cur: Required<Shot> = { ...base };
      const shot = (t: number, dur: number, o: Shot, ease = "power2.inOut") => {
        cur = { ...cur, ...o };
        tl.to(S, { ...cur, duration: dur, ease }, t);
      };
      const to = (o: Partial<typeof INITIAL>, t: number, dur: number, ease = "power2.inOut") =>
        tl.to(S, { ...o, duration: dur, ease }, t);
      const show = (sel: string, at: number) =>
        tl.fromTo(
          sel,
          { autoAlpha: 0, y: 36 },
          { autoAlpha: 1, y: 0, duration: 2, ease: "power3.out", stagger: 0.25 },
          at,
        );
      const hide = (sel: string, at: number) =>
        tl.to(sel, { autoAlpha: 0, y: -28, duration: 1.4, ease: "power2.in" }, at);

      /* 1. Hero, 0 to 7 */
      hide(".hero", 2.5);
      shot(0, 6, { bRotY: 0.1, camZ: X(7.2 + tight * 2.3, 11.8) }, "power1.inOut");

      /* 2. The dropper lifts, steps aside and lets one drop go, 6 to 24 */
      to({ world: 1 }, 6, 10);
      shot(6, 6, {
        bX: LAND_X - DROP_X,
        bRotX: 0,
        bRotY: 0,
        bRotZ: 0,
        camX: 0,
        camY: 1.15,
        tgtX: X(-0.1, LAND_X),
        tgtY: X(0.85, 0.6),
        camZ: X(6.4, 9),
      });
      to({ lift: 1 }, 6.5, 5.5);
      to({ drop: 1 }, 11, 3.2, "power1.out");
      shot(12, 2.4, { camZ: X(5.6, 8), tgtX: X(0, LAND_X) }, "power1.inOut");
      to({ drop: 2 }, 14.4, 2.6, "power2.in");
      shot(14.4, 2.8, { camY: 0.5, tgtY: -0.9, camZ: X(6.6, 9.6) }, "power2.in");
      to({ ink: 0 }, 14.8, 2.2);
      to({ ripple: 1 }, 16.9, 9, "power1.out");
      shot(17.2, 5, { camY: 2.1, tgtY: -1.25, camZ: X(6.9, 10.4) }, "power2.out");
      show(".fall", 17.4);
      hide(".fall", 22.2);

      /* 3. Under the surface: one colour for each active, 22 to 62 */
      shot(22.2, 5, { camX: 0, tgtX: 0, camY: -12, tgtY: -12, camZ: X(8.4, 11) }, "power2.inOut");
      to({ world: 2 }, 22.4, 3.4);
      tl.set(S, { word: 0.5 }, 23.2);
      to({ ink: 1 }, 23.4, 1);
      to({ word: 1 }, 23.6, 3.6);
      to({ body: 1 }, 24.4, 4, "power3.out");
      to({ orbit: 5 }, 24, 40, "none");
      const T = [27.4, 36.4, 45.4, 54.4];
      T.forEach((t, i) => {
        show(`.act-${i} > *`, t);
        hide(`.act-${i}`, i < 3 ? T[i + 1]! - 2 : 61);
        if (i < 3) {
          to({ world: 3 + i }, t + 6.4, 3);
          to({ word: 2 + i }, t + 6.4, 3);
          to({ form: 1 + i }, t + 5.9, 3.8);
        }
      });

      /* 4. The bottle comes apart, 62 to 84 */
      tl.set(S, { lift: 0, drop: 0, ripple: 0, poolY: -60 }, 61.8);
      to({ body: 0 }, 61.6, 2.2, "power2.in");
      to({ word: 5 }, 61.4, 2.4);
      to({ world: 6 }, 61.6, 4);
      tl.set(
        S,
        {
          bX: X(0.55, 0),
          bY: X(-24.13, -24),
          bRotX: 0.05,
          bRotY: -0.5,
          bRotZ: 0,
          bScale: X(0.62, 0.5),
        },
        61.8,
      );
      cur = {
        ...cur,
        bX: X(0.55, 0),
        bY: X(-24.13, -24),
        bRotX: 0.05,
        bRotY: -0.5,
        bRotZ: 0,
        bScale: X(0.62, 0.5),
      };
      shot(62, 5, { camY: -24, tgtY: -24, camZ: X(8.8, 11.4) }, "power2.inOut");
      to({ explode: 1 }, 65.4, 4.2);
      show(".parts-title", 66);
      shot(67.2, 13, { bRotY: 0.5 }, "none");
      hide(".parts-title", 80);
      to({ explode: 0 }, 80, 3.6);

      /* 5. Yours, 81 to 100 */
      to({ world: 7 }, 81, 5);

      tl.set(S, { poolY: -31 }, 80.6);
      to({ poolY: X(-25.72, -24.42) }, 81, 6, "power2.out");
      shot(80.4, 7, {
        bX: X(1.75, 0),
        bY: X(-24, -23),
        bScale: X(1, 0.78),
        bRotY: Math.PI * 2 - 0.22,
        bRotX: 0.04,
        bRotZ: X(0.07, 0.05),
        camY: X(-23.4, -23.3),
        tgtY: X(-24, -24.2),
        camZ: X(8.8, 13),
      });
      tl.fromTo(
        ".buy > *",
        { autoAlpha: 0, y: 30 },
        { autoAlpha: 1, y: 0, duration: 1.6, ease: "power3.out", stagger: 0.3 },
        86,
      );
      tl.to({}, { duration: 0.01 }, 100);
    }, st);

    ScrollTrigger.refresh();
    return () => {
      light.kill();
      gsap.ticker.remove(trace);
      ctx.revert();
      document.body.style.cursor = "";
      useUI.getState().set({ buyActive: false });
    };
  }, [mode]);

  const addToBag = (n: number) => {
    add(serum.slug, n);
    toast.success(
      n > 1 ? `${n} Radiance Serums added to your bag` : "Radiance Serum added to your bag",
    );
  };
  const dive = () => {
    const el = wrap.current;
    if (!el) return;
    const top = el.offsetTop + (el.offsetHeight - window.innerHeight) * 0.3;
    if (mode?.still) document.getElementById("inside")?.scrollIntoView();
    else if (lenisStore.lenis) lenisStore.lenis.scrollTo(top, { duration: 5.5 });
    else window.scrollTo({ top });
  };

  const buy = (
    <>
      <h2 className="disp text-[clamp(3rem,6.6vw,7rem)]">Radiance Serum</h2>
      <p className="max-w-[36ch] text-lg leading-snug md:text-xl">{serum.short}</p>
      <p className="flex items-baseline gap-4">
        <span className="disp text-5xl md:text-6xl">{formatINR(serum.price)}</span>
        <span className="text-lg">30 ml</span>
      </p>
      <div className="flex max-w-md items-stretch gap-3">
        <div className="stepper">
          <button aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}>
            <Minus />
          </button>
          <span aria-live="polite">{qty}</span>
          <button aria-label="Increase quantity" onClick={() => setQty((q) => q + 1)}>
            <Plus />
          </button>
        </div>
        <VButton className="flex-1" onClick={() => addToBag(qty)}>
          Add to bag
        </VButton>
      </div>
    </>
  );

  const fallback = (
    <img
      src={serum.img}
      alt="Velora Radiance Serum"
      className="absolute inset-0 h-full w-full object-cover"
    />
  );

  return (
    <>
      <section
        ref={wrap}
        className={mode?.still ? "relative" : "relative h-[1150vh] md:h-[1250vh]"}
        aria-label="Inside one drop of Radiance Serum"
      >
        <div ref={stage} className="stage sticky top-0 h-[100svh] w-full overflow-hidden">
          <div className="absolute inset-0">
            {mode &&
              (mode.webgl ? (
                <SceneBoundary fallback={fallback}>
                  <Suspense fallback={null}>
                    <Experience
                      key={String(mode.mobile)}
                      quality={mode.quality}
                      mobile={mode.mobile}
                      active={active}
                    />
                  </Suspense>
                </SceneBoundary>
              ) : (
                fallback
              ))}
          </div>

          <div className="pointer-events-none absolute inset-0">
            <div className="hero stage-foot">
              <h1 className="disp text-[clamp(2.9rem,6.2vw,6.8rem)]">
                Four actives.
                <br />
                One drop.
              </h1>
              <div className="pointer-events-auto">
                <p className="max-w-[34ch] text-lg leading-snug md:text-xl">
                  Radiance Serum is a light daily serum for hydrated, brighter, even-looking skin.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <VButton onClick={() => addToBag(1)}>
                    Add to bag, {formatINR(serum.price)}
                  </VButton>
                  <VButton variant="glass" onClick={dive}>
                    See inside the drop
                  </VButton>
                </div>
              </div>
            </div>

            <h2 className="fall stage-foot disp invisible text-[clamp(2.9rem,7vw,7.8rem)]">
              It starts with one.
            </h2>

            {ACTIVES.map((a, i) => (
              <div key={a.name} className={`act-${i} stage-copy`}>
                <h2 className="disp invisible text-[clamp(3rem,6.4vw,7rem)]">{a.name}</h2>
                <p className="invisible mt-4 max-w-[30ch] text-lg leading-snug md:text-[1.45rem]">
                  {a.line}
                </p>
              </div>
            ))}

            <h2 className="parts-title disp invisible absolute left-[5vw] top-[6rem] text-[clamp(2.8rem,5.6vw,6rem)] md:top-[20svh]">
              Nothing in it
              <br />
              you don't need
            </h2>
            <svg className="absolute inset-0 h-full w-full" aria-hidden>
              {PARTS.map(([t]) => (
                <g key={t} stroke="var(--ink)" strokeWidth="1.25">
                  <line className="part-line" style={{ opacity: 0 }} />
                  <circle className="part-dot" r="4" fill="#ff8a66" style={{ opacity: 0 }} />
                </g>
              ))}
            </svg>
            <ul className="parts">
              {PARTS.map(([t, d]) => (
                <li key={t} className="part" style={{ opacity: 0 }}>
                  <strong>{t}</strong>
                  {d}
                </li>
              ))}
            </ul>

            <div className={`buy stage-buy ${buyActive ? "pointer-events-auto" : ""}`}>
              {!mode?.still && buy}
            </div>
          </div>
        </div>
      </section>

      {mode?.still && (
        <section id="inside" className="px-[5vw] py-20">
          <ul className="grid gap-10 md:grid-cols-4">
            {ACTIVES.map((a) => (
              <li key={a.name}>
                <h2 className="disp text-4xl">
                  {a.pct} {a.name}
                </h2>
                <p className="mt-3">{a.line}</p>
              </li>
            ))}
          </ul>
          <div className="mt-20 space-y-6">{buy}</div>
        </section>
      )}
    </>
  );
}
