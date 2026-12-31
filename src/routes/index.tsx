import { createFileRoute } from "@tanstack/react-router";
import { Story } from "@/components/home/Story";
import { HowTo } from "@/components/home/HowTo";
import { Ritual } from "@/components/home/Ritual";
import { Footer } from "@/components/velora/Footer";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Velora Radiance Serum | Four actives in one drop" },
      {
        name: "description",
        content:
          "Go inside one drop of Velora Radiance Serum: 2% hyaluronic complex, 10% vitamin C, 5% niacinamide and peptides in one weightless drop. ₹2,499.",
      },
      { property: "og:title", content: "Velora Radiance Serum" },
      {
        property: "og:description",
        content:
          "Vitamin C, niacinamide, hyaluronic complex and peptides in one light daily serum.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <main>
      <Story />
      <HowTo />
      <Ritual />
      <Footer />
    </main>
  );
}
