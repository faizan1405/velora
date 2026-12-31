/** What each product page adds beyond the basics in products.ts */
export type Details = {
  /** page tint, and the deeper pair behind the ingredients */
  tone: string;
  deep: [string, string];
  /** set when the deep pair is too dark for plum type */
  dark?: boolean;
  headline: string;
  /** taken from the product's own ingredient list */
  keys: { name: string; line: string }[];
  steps: string[];
  note?: string;
  pairs: [string, string];
};

export const details: Record<string, Details> = {
  "radiance-serum": {
    tone: "#ffd9c4",
    deep: ["#ff6f4a", "#ffb98a"],
    headline: "Four actives share the work",
    keys: [
      {
        name: "10% vitamin C",
        line: "Brightens dull, uneven tone and stays stable in the bottle.",
      },
      { name: "5% niacinamide", line: "Refines the look of pores and supports the barrier." },
      { name: "2% hyaluronic complex", line: "Three weights that hold water at different depths." },
      { name: "2 peptides", line: "Support the look of firm, springy skin over time." },
    ],
    steps: [
      "Warm 3 to 4 drops between your fingertips.",
      "Press into clean skin, morning and evening.",
      "Follow with moisturiser, and SPF in the morning.",
    ],
    pairs: ["vitamin-c-essence", "barrier-moisturizer"],
  },
  "hydrating-cleanser": {
    tone: "#cdeaf5",
    deep: ["#3aa6de", "#bdebfa"],
    headline: "Cleans without the tight feeling",
    keys: [
      { name: "Glycerin", line: "Draws in water, so skin feels soft after you rinse." },
      { name: "Oat kernel oil", line: "Gives back some of the lipids that washing takes away." },
      { name: "Coco-glucoside", line: "A mild cleanser made from coconut and sugar." },
    ],
    steps: [
      "Start with damp skin and a small amount of gel.",
      "Massage for 30 seconds until it turns to milk.",
      "Rinse with lukewarm water and pat dry.",
    ],
    pairs: ["vitamin-c-essence", "radiance-serum"],
  },
  "barrier-moisturizer": {
    tone: "#ffd3d6",
    deep: ["#ea4583", "#ffbdd0"],
    headline: "Built like your own barrier",
    keys: [
      { name: "3 ceramides", line: "NP, AP and EOP, the same types your skin makes." },
      { name: "Cholesterol", line: "Works with the ceramides to keep moisture in." },
      { name: "Squalane", line: "A light oil that softens without a greasy finish." },
    ],
    steps: [
      "Let your serum sink in first.",
      "Take a pea-sized amount and warm it in your hands.",
      "Smooth over face and neck, morning and night.",
    ],
    pairs: ["radiance-serum", "hydrating-cleanser"],
  },
  "vitamin-c-essence": {
    tone: "#ffcf80",
    deep: ["#ff6a13", "#ffb545"],
    headline: "Brightness, before anything else",
    keys: [
      {
        name: "Ascorbyl glucoside",
        line: "A stable, gentle form of vitamin C for more even tone.",
      },
      { name: "Ferulic acid", line: "An antioxidant that is often paired with vitamin C." },
      { name: "Glycerin", line: "Leaves skin slightly damp, ready for the next layer." },
    ],
    steps: [
      "Use it straight after cleansing.",
      "Pour a few drops into your palm.",
      "Pat in until absorbed, then go on to serum.",
    ],
    pairs: ["radiance-serum", "spf-50-sunscreen"],
  },
  "overnight-repair-cream": {
    tone: "#dcc3ea",
    deep: ["#4a1a55", "#a06bc4"],
    dark: true,
    headline: "Slow work, done overnight",
    keys: [
      {
        name: "Encapsulated retinal",
        line: "A form of vitamin A for smoother, firmer-looking skin.",
      },
      { name: "Palmitoyl tripeptide-5", line: "A peptide that supports the look of firmness." },
      { name: "Bisabolol", line: "A calming ingredient, first found in chamomile." },
    ],
    steps: [
      "Start with 3 to 4 nights a week.",
      "Apply as the last step of your evening.",
      "Wear SPF the next morning, every time.",
    ],
    note: "Contains retinal, a form of vitamin A. Do not use it while pregnant or trying to conceive, and ask your doctor if you are breastfeeding.",
    pairs: ["hydrating-cleanser", "radiance-serum"],
  },
  "spf-50-sunscreen": {
    tone: "#ffd0b0",
    deep: ["#ff7f50", "#ffd27a"],
    headline: "The step that protects the rest",
    keys: [
      { name: "SPF 50 PA++++", line: "Broad-spectrum cover against both UVB and UVA." },
      { name: "Two modern filters", line: "Clear on skin, so there is no white cast on any tone." },
      { name: "Niacinamide", line: "Helps keep tone even while you are out." },
    ],
    steps: [
      "Apply generously as the last morning step.",
      "Use about two finger lengths for face and neck.",
      "Reapply every two hours outdoors.",
    ],
    pairs: ["vitamin-c-essence", "radiance-serum"],
  },
};

/** The order products go on the skin */
export const ORDER = [
  "hydrating-cleanser",
  "vitamin-c-essence",
  "radiance-serum",
  "barrier-moisturizer",
  "spf-50-sunscreen",
  "overnight-repair-cream",
] as const;
