import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/lib/cart-store";
import { formatINR, getProduct } from "@/lib/products";
import { VButton } from "@/components/velora/VButton";

const RITUALS = {
  Morning: [
    "hydrating-cleanser",
    "vitamin-c-essence",
    "radiance-serum",
    "barrier-moisturizer",
    "spf-50-sunscreen",
  ],
  Night: ["hydrating-cleanser", "vitamin-c-essence", "radiance-serum", "overnight-repair-cream"],
} as const;
type Time = keyof typeof RITUALS;

/** Build a routine in the order it goes on the skin, then add it in one go. */
export function Ritual() {
  const add = useCart((s) => s.add);
  const [time, setTime] = useState<Time>("Morning");
  const [skipped, setSkipped] = useState<string[]>([]);
  const steps = RITUALS[time].map((s) => getProduct(s)!);
  const picked = steps.filter((p) => !skipped.includes(p.slug));
  const total = picked.reduce((a, p) => a + p.price, 0);
  const toggle = (slug: string) =>
    setSkipped((s) => (s.includes(slug) ? s.filter((x) => x !== slug) : [...s, slug]));

  return (
    <section id="ritual" className={`ritual ${time === "Night" ? "is-night" : ""}`}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <h2 className="disp text-[clamp(2.6rem,min(5.6vw,9.5svh),6rem)]">Build your ritual</h2>
        <div className="switch" role="group" aria-label="Time of day">
          {(Object.keys(RITUALS) as Time[]).map((t) => (
            <button key={t} type="button" aria-pressed={time === t} onClick={() => setTime(t)}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <ol key={time} className="ritual-row">
        {steps.map((p, i) => {
          const on = !skipped.includes(p.slug);
          return (
            <li
              key={p.slug}
              className={on ? "is-on" : ""}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <Link to="/product/$slug" params={{ slug: p.slug }} aria-label={`See ${p.name}`}>
                <img src={p.img} alt={p.name} width={896} height={1152} loading="lazy" />
              </Link>
              <div>
                <h3>
                  {i + 1}. {p.name}
                </h3>
                <p>{formatINR(p.price)}</p>
              </div>
              <button
                type="button"
                aria-pressed={on}
                aria-label={on ? `Leave out ${p.name}` : `Include ${p.name}`}
                onClick={() => toggle(p.slug)}
              >
                {on ? <Check /> : <Plus />}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
        <p className="text-lg md:text-xl" aria-live="polite">
          {picked.length === 0 ? (
            "Pick at least one step."
          ) : (
            <>
              <strong>
                {picked.length} {picked.length === 1 ? "step" : "steps"}, {formatINR(total)}
              </strong>
              {total > 2000 ? ", with free shipping" : ""}
            </>
          )}
        </p>
        <VButton
          variant={time === "Night" ? "light" : "solid"}
          disabled={picked.length === 0}
          onClick={() => {
            picked.forEach((p) => add(p.slug, 1));
            toast.success(`Your ${time.toLowerCase()} ritual is in the bag`);
          }}
        >
          Add {time.toLowerCase()} ritual to bag
        </VButton>
      </div>
    </section>
  );
}
