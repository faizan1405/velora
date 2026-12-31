import { Link } from "@tanstack/react-router";

export function Footer() {
  return (
    <footer className="overflow-hidden bg-[linear-gradient(#f0628e,#ffc593)] px-[5vw] pt-20 md:pt-28">
      <div className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
        <p className="disp max-w-[16ch] text-[clamp(2.2rem,4vw,4rem)]">
          Fewer formulas, better evenings.
        </p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-2 text-lg font-semibold">
          <Link to="/shop" className="nav-link">
            Shop
          </Link>
          <Link to="/science" className="nav-link">
            The actives
          </Link>
          <Link to="/about" className="nav-link">
            About
          </Link>
        </nav>
      </div>
      <p className="mt-12 flex flex-wrap justify-between gap-2">
        <span>© 2026 Velora</span>
        <span>Made in India</span>
      </p>
      <p
        aria-hidden
        className="disp -mb-[0.2em] mt-4 text-center text-[34vw] leading-[0.8] text-white"
      >
        Velora
      </p>
    </footer>
  );
}
