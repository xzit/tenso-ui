import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { choiceState, findPlan, findVariant, type ProductVariant } from "@/components/ui/product-form";

const variants: ProductVariant[] = [
  { id: "black-s", options: { color: "Black", size: "S" } },
  { id: "black-m", options: { color: "Black", size: "M" }, available: false },
  { id: "white-m", options: { color: "White", size: "M" } },
  { id: "black-l", options: { color: "Black", size: "L" }, available: false },
];

describe("product plans", () => {
  const plans = [
    { id: "once", label: "Once" },
    { id: "month", label: "Every month" },
  ];

  test("starts with the first one and keeps the picked one", () => {
    assert.equal(findPlan(plans, undefined).plan?.id, "once");
    assert.equal(findPlan(plans, undefined, "month").plan?.id, "month");
    assert.equal(findPlan(undefined, undefined).plan, undefined);
  });

  test("a variant's own plans win, and one it doesn't have goes back to its first", () => {
    const own = { id: "a", options: {}, plans: [{ id: "month", label: "Every month", price: "$9.00" }] };
    assert.equal(findPlan(plans, own, "month").plan?.price, "$9.00");
    assert.equal(findPlan(plans, own, "once").plan?.id, "month");
    assert.deepEqual(findPlan(plans, { ...own, plans: [] }).plans, []);
  });
});

describe("product variants", () => {
  test("finds the combination, and nothing for one that doesn't exist", () => {
    assert.equal(findVariant(variants, { color: "White", size: "M" })?.id, "white-m");
    assert.equal(findVariant(variants, { color: "White", size: "S" }), undefined);
  });

  test("a product with one variant and no options matches it", () => {
    assert.equal(findVariant([{ id: "only", options: {} }], {})?.id, "only");
  });

  test("tells a choice sold out everywhere from one sold out only here", () => {
    const picked = { color: "Black", size: "S" };
    assert.equal(choiceState(variants, picked, "size", "S"), "available");
    // Black / M is sold out, but White / M isn't: the reader can still go there.
    assert.equal(choiceState(variants, picked, "size", "M"), "elsewhere");
    assert.equal(choiceState(variants, picked, "size", "L"), "sold-out");
    // White / S doesn't exist.
    assert.equal(choiceState(variants, picked, "color", "White"), "elsewhere");
  });
});
