import type { ComponentType } from "react";
import { BlogList1 } from "@/components/blocks/blog-list-1";
import { BlogList2 } from "@/components/blocks/blog-list-2";
import { BlogList3 } from "@/components/blocks/blog-list-3";
import { BlogPost1 } from "@/components/blocks/blog-post-1";
import { BlogPost2 } from "@/components/blocks/blog-post-2";
import { BlogPost3 } from "@/components/blocks/blog-post-3";
import { Cart1 } from "@/components/blocks/cart-1";
import { Cart2 } from "@/components/blocks/cart-2";
import { Cart3 } from "@/components/blocks/cart-3";
import { Contact1 } from "@/components/blocks/contact-1";
import { Contact2 } from "@/components/blocks/contact-2";
import { Contact3 } from "@/components/blocks/contact-3";
import { Cta1 } from "@/components/blocks/cta-1";
import { Cta2 } from "@/components/blocks/cta-2";
import { Cta3 } from "@/components/blocks/cta-3";
import { LongForm1 } from "@/components/blocks/long-form-1";
import { LongForm2 } from "@/components/blocks/long-form-2";
import { LongForm3 } from "@/components/blocks/long-form-3";
import { Faq1 } from "@/components/blocks/faq-1";
import { Faq2 } from "@/components/blocks/faq-2";
import { Faq3 } from "@/components/blocks/faq-3";
import { Features1 } from "@/components/blocks/features-1";
import { Features2 } from "@/components/blocks/features-2";
import { Features3 } from "@/components/blocks/features-3";
import { Footer1 } from "@/components/blocks/footer-1";
import { Footer2 } from "@/components/blocks/footer-2";
import { Footer3 } from "@/components/blocks/footer-3";
import { Grid1 } from "@/components/blocks/grid-1";
import { Grid2 } from "@/components/blocks/grid-2";
import { Grid3 } from "@/components/blocks/grid-3";
import { Header1 } from "@/components/blocks/header-1";
import { Header2 } from "@/components/blocks/header-2";
import { Header3 } from "@/components/blocks/header-3";
import { Hero1 } from "@/components/blocks/hero-1";
import { Hero2 } from "@/components/blocks/hero-2";
import { Hero3 } from "@/components/blocks/hero-3";
import { Logos1 } from "@/components/blocks/logos-1";
import { Logos2 } from "@/components/blocks/logos-2";
import { Logos3 } from "@/components/blocks/logos-3";
import { Navbar1 } from "@/components/blocks/navbar-1";
import { Navbar2 } from "@/components/blocks/navbar-2";
import { Navbar3 } from "@/components/blocks/navbar-3";
import { Newsletter1 } from "@/components/blocks/newsletter-1";
import { Newsletter2 } from "@/components/blocks/newsletter-2";
import { Newsletter3 } from "@/components/blocks/newsletter-3";
import { NotFound1 } from "@/components/blocks/not-found-1";
import { NotFound2 } from "@/components/blocks/not-found-2";
import { NotFound3 } from "@/components/blocks/not-found-3";
import { Order1 } from "@/components/blocks/order-1";
import { Order2 } from "@/components/blocks/order-2";
import { Order3 } from "@/components/blocks/order-3";
import { Pricing1 } from "@/components/blocks/pricing-1";
import { Pricing2 } from "@/components/blocks/pricing-2";
import { Pricing3 } from "@/components/blocks/pricing-3";
import { ProductDetail1 } from "@/components/blocks/product-detail-1";
import { ProductDetail2 } from "@/components/blocks/product-detail-2";
import { ProductDetail3 } from "@/components/blocks/product-detail-3";
import { ProductList1 } from "@/components/blocks/product-list-1";
import { ProductList2 } from "@/components/blocks/product-list-2";
import { ProductList3 } from "@/components/blocks/product-list-3";
import { Stats1 } from "@/components/blocks/stats-1";
import { Stats2 } from "@/components/blocks/stats-2";
import { Stats3 } from "@/components/blocks/stats-3";
import { Testimonials1 } from "@/components/blocks/testimonials-1";
import { Testimonials2 } from "@/components/blocks/testimonials-2";
import { Testimonials3 } from "@/components/blocks/testimonials-3";
import * as demos from "./primitives";

export interface Preview {
  component: ComponentType;
  kind: "primitive" | "block";
  /**
   * Other looks of the same component, each at /preview/<name>/<variant> (e.g. "dark"),
   * for the docs to show next to the default one.
   */
  variants?: Record<string, { component: ComponentType }>;
}

const primitive = (component: ComponentType): Preview => ({ component, kind: "primitive" });
const block = (component: ComponentType): Preview => ({ component, kind: "block" });

export const previews: Record<string, Preview> = {
  button: primitive(demos.ButtonDemo),
  "theme-toggle": primitive(demos.ThemeToggleDemo),
  // The script would fight the mode the docs pick for the preview, so its page shows the toggle.
  input: primitive(demos.InputDemo),
  "number-field": primitive(demos.NumberFieldDemo),
  "auto-form": primitive(demos.AutoFormDemo),
  "cart-form": primitive(demos.CartFormDemo),
  item: primitive(demos.ItemDemo),
  field: primitive(demos.FieldDemo),
  "product-form": primitive(demos.ProductFormDemo),
  summary: primitive(demos.SummaryDemo),
  textarea: primitive(demos.TextareaDemo),
  label: primitive(demos.LabelDemo),
  badge: primitive(demos.BadgeDemo),
  heading: primitive(demos.HeadingDemo),
  "icon-box": primitive(demos.IconBoxDemo),
  card: primitive(demos.CardDemo),
  separator: primitive(demos.SeparatorDemo),
  container: primitive(demos.ContainerDemo),
  placeholder: primitive(demos.PlaceholderDemo),
  media: primitive(demos.MediaDemo),
  accordion: primitive(demos.AccordionDemo),
  dialog: primitive(demos.DialogDemo),
  breadcrumb: primitive(demos.BreadcrumbDemo),
  checkbox: primitive(demos.CheckboxDemo),
  select: primitive(demos.SelectDemo),
  tabs: primitive(demos.TabsDemo),
  "toggle-group": primitive(demos.ToggleGroupDemo),
  pagination: primitive(demos.PaginationDemo),
  avatar: primitive(demos.AvatarDemo),
  "navbar-1": block(() => <Navbar1 />),
  "navbar-2": block(() => <Navbar2 />),
  "navbar-3": block(() => <Navbar3 />),
  "header-1": block(() => <Header1 />),
  "header-2": block(() => <Header2 />),
  "header-3": block(() => <Header3 />),
  "hero-1": block(() => <Hero1 />),
  "hero-2": block(() => <Hero2 />),
  "hero-3": block(() => <Hero3 />),
  "logos-1": block(() => <Logos1 />),
  "logos-2": block(() => <Logos2 />),
  "logos-3": block(() => <Logos3 />),
  "features-1": block(() => <Features1 />),
  "features-2": block(() => <Features2 />),
  "features-3": block(() => <Features3 />),
  "stats-1": block(() => <Stats1 />),
  "stats-2": block(() => <Stats2 />),
  "stats-3": block(() => <Stats3 />),
  "testimonials-1": block(() => <Testimonials1 />),
  "testimonials-2": block(() => <Testimonials2 />),
  "testimonials-3": block(() => <Testimonials3 />),
  "pricing-1": block(() => <Pricing1 />),
  "pricing-2": block(() => <Pricing2 />),
  "pricing-3": block(() => <Pricing3 />),
  "blog-list-1": block(() => <BlogList1 />),
  "blog-list-2": block(() => <BlogList2 />),
  "blog-list-3": block(() => <BlogList3 />),
  "blog-post-1": block(() => <BlogPost1 />),
  "blog-post-2": block(() => <BlogPost2 />),
  "blog-post-3": block(() => <BlogPost3 />),
  "long-form-1": block(() => <LongForm1 />),
  "long-form-2": block(() => <LongForm2 />),
  "long-form-3": block(() => <LongForm3 />),
  "grid-1": block(() => <Grid1 />),
  "grid-2": block(() => <Grid2 />),
  "grid-3": block(() => <Grid3 />),
  "product-list-1": block(() => <ProductList1 />),
  "product-list-2": block(() => <ProductList2 />),
  "product-list-3": block(() => <ProductList3 />),
  "product-detail-1": block(() => <ProductDetail1 />),
  "product-detail-2": block(() => <ProductDetail2 />),
  "product-detail-3": block(() => <ProductDetail3 />),
  "cart-1": block(() => <Cart1 />),
  "cart-2": block(() => <Cart2 />),
  "cart-3": block(() => <Cart3 />),
  "order-1": block(() => <Order1 />),
  "order-2": block(() => <Order2 />),
  "order-3": block(() => <Order3 />),
  "faq-1": block(() => <Faq1 />),
  "faq-2": block(() => <Faq2 />),
  "faq-3": block(() => <Faq3 />),
  "cta-1": block(() => <Cta1 />),
  "cta-2": block(() => <Cta2 />),
  "cta-3": block(() => <Cta3 />),
  "newsletter-1": block(() => <Newsletter1 />),
  "newsletter-2": block(() => <Newsletter2 />),
  // The examples on /docs/theming#section-colors.
  "newsletter-3": {
    ...block(() => <Newsletter3 />),
    variants: {
      surface: { component: () => <Newsletter3 className="bg-surface" /> },
      dark: { component: () => <Newsletter3 className="dark" /> },
    },
  },
  "contact-1": block(() => <Contact1 />),
  "contact-2": block(() => <Contact2 />),
  "contact-3": block(() => <Contact3 />),
  "footer-1": block(() => <Footer1 />),
  "footer-2": block(() => <Footer2 />),
  "footer-3": block(() => <Footer3 />),
  "not-found-1": block(() => <NotFound1 />),
  "not-found-2": block(() => <NotFound2 />),
  "not-found-3": block(() => <NotFound3 />),
};
