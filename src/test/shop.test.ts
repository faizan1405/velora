import { beforeEach, describe, expect, it } from "vitest";
import { useCart } from "@/lib/cart-store";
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
