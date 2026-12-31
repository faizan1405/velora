import { beforeEach, describe, expect, it } from "vitest";
import { useCart } from "@/lib/cart-store";
import { ORDER, details } from "@/lib/product-details";
import { formatINR, getProduct, products } from "@/lib/products";

describe("bag", () => {
  beforeEach(() => useCart.setState({ items: [], open: false }));
  it("adds, merges and opens", () => {
    useCart.getState().add("radiance-serum", 2);
    useCart.getState().add("radiance-serum");
    expect(useCart.getState().items).toEqual([{ slug: "radiance-serum", qty: 3 }]);
    expect(useCart.getState().open).toBe(true);
  });
  it("never drops below one, and removes", () => {
    useCart.getState().add("radiance-serum");
    useCart.getState().setQty("radiance-serum", 0);
    expect(useCart.getState().items[0]?.qty).toBe(1);
    useCart.getState().remove("radiance-serum");
    expect(useCart.getState().items).toEqual([]);
  });
});

it("keeps every product reachable and priced", () => {
  expect(products).toHaveLength(6);
  products.forEach((p) => expect(getProduct(p.slug)?.price).toBeGreaterThan(0));
  expect(formatINR(2499)).toBe("₹2,499");
});

it("gives every product a full page", () => {
  expect([...ORDER].sort()).toEqual(products.map((p) => p.slug).sort());
  products.forEach((p) => {
    const d = details[p.slug]!;
    expect(d.keys.length).toBeGreaterThanOrEqual(3);
    expect(d.steps).toHaveLength(3);
    d.pairs.forEach((x) => {
      expect(getProduct(x)).toBeDefined();
      expect(x).not.toBe(p.slug);
    });
  });
});
