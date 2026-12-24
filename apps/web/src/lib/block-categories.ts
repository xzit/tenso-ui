/**
 * Registry category of each block, mapped to its card page under /docs/blocks. The slug
 * is the category name itself (/docs/blocks/hero), the same word `tenso add` uses.
 */
export const blockCategories: Record<string, { slug: string; title: string }> = {
  navbar: { slug: "navbar", title: "Navbars" },
  hero: { slug: "hero", title: "Heroes" },
  header: { slug: "header", title: "Headers" },
  logos: { slug: "logos", title: "Logos" },
  features: { slug: "features", title: "Features" },
  stats: { slug: "stats", title: "Stats" },
  testimonials: { slug: "testimonials", title: "Testimonials" },
  pricing: { slug: "pricing", title: "Pricing" },
  "blog-list": { slug: "blog-list", title: "Blog lists" },
  "blog-post": { slug: "blog-post", title: "Blog posts" },
  "long-form": { slug: "long-form", title: "Long-form" },
  grid: { slug: "grid", title: "Grids" },
  "product-list": { slug: "product-list", title: "Product lists" },
  "product-detail": { slug: "product-detail", title: "Product details" },
  cart: { slug: "cart", title: "Carts" },
  order: { slug: "order", title: "Orders" },
  faq: { slug: "faq", title: "FAQ" },
  cta: { slug: "cta", title: "Call to action" },
  newsletter: { slug: "newsletter", title: "Newsletters" },
  contact: { slug: "contact", title: "Contact" },
  footer: { slug: "footer", title: "Footers" },
  "not-found": { slug: "not-found", title: "Not found" },
};
