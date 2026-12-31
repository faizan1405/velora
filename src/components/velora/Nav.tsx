import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useCart } from "@/lib/cart-store";

const LINKS = [
  { to: "/shop", label: "Shop" },
  { to: "/science", label: "The actives" },
  { to: "/about", label: "About" },
] as const;

export function Nav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const items = useCart((s) => s.items);
  const setOpen = useCart((s) => s.setOpen);
  const [mounted, setMounted] = useState(false);
  const [menu, setMenu] = useState(false);
  const [past, setPast] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    // over the film the bar is clear, over ordinary content it needs a surface
    const check = () => {
      const film = document.querySelector<HTMLElement>(".stage")?.parentElement;
      setPast(!film || film.getBoundingClientRect().bottom < 90);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [pathname]);
  useEffect(() => {
    if (!menu) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [menu]);
  const count = mounted ? items.reduce((a, i) => a + i.qty, 0) : 0;

  return (
    <header
      className={`nav ${(past && pathname === "/") || pathname !== "/" || menu ? "is-solid" : ""}`}
    >
      <nav aria-label="Main">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Velora home">
          <img src="/favicon.png" alt="" width={36} height={36} className="h-9 w-9 rounded-full" />
          <span className="disp text-[1.9rem]">Velora</span>
        </Link>
        <div className="hidden items-center gap-9 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="nav-link"
              activeProps={{ className: "nav-link is-here" }}
            >
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="min-h-11 px-3 font-semibold md:hidden"
            aria-expanded={menu}
            aria-controls="menu"
            onClick={() => setMenu(!menu)}
          >
            {menu ? "Close" : "Menu"}
          </button>
          <button
            type="button"
            className="bag"
            onClick={() => setOpen(true)}
            aria-label={`Open bag, ${count} ${count === 1 ? "item" : "items"}`}
          >
            Bag{count > 0 && <span>{count}</span>}
          </button>
        </div>
      </nav>
      {menu && (
        <div id="menu" className="px-[5vw] pb-6 md:hidden">
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setMenu(false)}
              className="disp block py-2.5 text-4xl"
            >
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
