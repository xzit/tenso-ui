/** A product with a sold out variant, and one with plans of its own. */
export const data = {
  options: [
    { label: "Color", name: "color", values: ["Black", "Sand"] },
    { label: "Size", name: "size", values: ["S", "M"] },
  ],
  plans: [
    { id: "once", label: "Once" },
    { id: "monthly", label: "Every month", price: "$40", compareAtPrice: "$48", note: "Save" },
  ],
  variants: [
    { id: "black-s", options: { color: "Black", size: "S" }, price: "$48", available: false },
    { id: "black-m", options: { color: "Black", size: "M" }, price: "$50", image: 1 },
    { id: "sand-s", options: { color: "Sand", size: "S" }, price: "$52" },
    {
      id: "sand-m",
      options: { color: "Sand", size: "M" },
      price: "$54",
      plans: [{ id: "monthly", label: "Every month", price: "$44" }],
    },
  ],
};
