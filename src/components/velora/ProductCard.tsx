import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/lib/cart-store";
import { formatINR, type Product } from "@/lib/products";

export function ProductCard({ p }: { p: Product }) {
  const add = useCart((s) => s.add);
  return (
    <article className="card">
      <div className="card-img">
        <Link
          to="/product/$slug"
          params={{ slug: p.slug }}
          aria-label={`See ${p.name}`}
          tabIndex={-1}
        >
          <img src={p.img} alt={p.name} width={896} height={1152} loading="lazy" />
        </Link>
        <button
          type="button"
          aria-label={`Add ${p.name} to bag`}
          onClick={() => {
            add(p.slug, 1);
            toast.success(`${p.name} added to your bag`);
          }}
        >
          <Plus />
        </button>
      </div>
      <Link to="/product/$slug" params={{ slug: p.slug }} className="mt-4 block">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="disp text-[1.75rem]">{p.name}</h3>
          <span className="text-lg font-semibold">{formatINR(p.price)}</span>
        </div>
        <p className="mt-1 max-w-[36ch] leading-snug">{p.short}</p>
      </Link>
    </article>
  );
}
