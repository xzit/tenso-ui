import { CartDiscount, CartQuantity, CartRemove } from "@/components/ui/cart-form";
import { Field } from "@/components/ui/field";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Summary } from "@/components/ui/summary";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarGroup } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { IconBox } from "@/components/ui/icon-box";
import { Input } from "@/components/ui/input";
import { NumberField } from "@/components/ui/number-field";
import {
  ProductForm,
  ProductOptions,
  ProductPlans,
  ProductPrice,
  ProductProvider,
  ProductSubmit,
} from "@/components/ui/product-form";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Media } from "@/components/ui/media";
import { Placeholder } from "@/components/ui/placeholder";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AutoFormDemo } from "./auto-form-demo";
import { DialogDemo } from "./dialog-demo";
import { TabsDemo } from "./tabs-demo";
import { ThemeToggleDemo } from "./theme-toggle-demo";

export function ButtonDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button>Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Ghost</Button>
      <ButtonLink href="#" variant="link">
        Link
      </ButtonLink>
      <Button size="sm">Small</Button>
      <Button size="lg">Large</Button>
    </div>
  );
}

export function InputDemo() {
  return (
    <div className="mx-auto max-w-sm">
      <Input placeholder="Email address" />
    </div>
  );
}

export function TextareaDemo() {
  return (
    <div className="mx-auto max-w-sm">
      <Textarea placeholder="Your message" />
    </div>
  );
}

export function LabelDemo() {
  return (
    <div className="mx-auto grid max-w-sm gap-2">
      <Label htmlFor="label-demo">Email</Label>
      <Input id="label-demo" type="email" placeholder="you@example.com" />
    </div>
  );
}

const infoIcon = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10" />
    <path d="M12 16v-4M12 8h.01" />
  </svg>
);

export function AlertDemo() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <Alert>
        {infoIcon}
        <AlertTitle>Alert title</AlertTitle>
        <AlertDescription>A short message for the reader, with a button to act on it.</AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline">
            Button
          </Button>
        </AlertAction>
      </Alert>
      <Alert>
        {infoIcon}
        <AlertDescription>A message with no title.</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        {infoIcon}
        <AlertTitle>Something went wrong</AlertTitle>
        <AlertDescription>Say what happened and what to do next.</AlertDescription>
      </Alert>
    </div>
  );
}

export function BadgeDemo() {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Badge>Primary muted</Badge>
      <Badge variant="primary">Primary</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="outline">Outline</Badge>
      <Badge variant="primary" size="count">
        3
      </Badge>
    </div>
  );
}

export function HeadingDemo() {
  return (
    <div className="flex flex-col gap-3">
      <Heading as="h1" size="display">
        Display heading
      </Heading>
      <Heading>Title heading</Heading>
      <Heading as="h3" size="subtitle">
        Subtitle heading
      </Heading>
    </div>
  );
}

const demoIcon = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z" />
  </svg>
);

export function IconBoxDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <IconBox>{demoIcon}</IconBox>
      <IconBox variant="solid">{demoIcon}</IconBox>
      <IconBox variant="outline">{demoIcon}</IconBox>
      <IconBox variant="ghost">{demoIcon}</IconBox>
      <IconBox size="lg" shape="circle">
        {demoIcon}
      </IconBox>
    </div>
  );
}

export function CardDemo() {
  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle>Card title</CardTitle>
        <CardDescription>A short description of what this card is about.</CardDescription>
      </CardHeader>
      <CardContent>
        <Placeholder className="aspect-video" />
      </CardContent>
      <CardFooter>
        <Button size="sm">Action</Button>
      </CardFooter>
    </Card>
  );
}

export function SeparatorDemo() {
  return (
    <div className="mx-auto max-w-sm">
      <p className="text-sm font-medium">Section title</p>
      <Separator className="my-4" />
      <div className="flex h-5 items-center gap-4 text-sm">
        <span>Docs</span>
        <Separator orientation="vertical" />
        <span>Blog</span>
        <Separator orientation="vertical" />
        <span>Pricing</span>
      </div>
    </div>
  );
}

export function ContainerDemo() {
  return (
    <Container size="md">
      <Placeholder className="h-32">Container md</Placeholder>
    </Container>
  );
}

export function MediaDemo() {
  return (
    <div className="mx-auto grid max-w-md grid-cols-2 gap-4">
      <Media
        source={{ src: "/examples/photo.webp", alt: "Concrete room lit by vertical lights" }}
        className="aspect-square"
      />
      <Media className="aspect-square" />
    </div>
  );
}

export function PlaceholderDemo() {
  return <Placeholder className="mx-auto aspect-video max-w-md" />;
}

export function AccordionDemo() {
  return (
    <Accordion className="mx-auto max-w-md">
      {["What is tenso/ui?", "Does it need dependencies?", "Can I change the styles?"].map((question) => (
        <AccordionItem key={question} name="accordion-demo">
          <AccordionTrigger>{question}</AccordionTrigger>
          <AccordionContent>The answer goes here. Items that share a name open one at a time.</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export { AutoFormDemo, DialogDemo, ThemeToggleDemo };

export function BreadcrumbDemo() {
  return (
    <Breadcrumb className="flex justify-center">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#">Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="#">Shop</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Product name</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function CheckboxDemo() {
  return (
    <div className="mx-auto flex w-fit flex-col gap-3 text-sm text-foreground">
      <label className="flex items-center gap-3">
        <Checkbox name="checkbox-demo" defaultChecked />
        Send me product news
      </label>
      <label className="flex items-center gap-3">
        <Checkbox name="checkbox-demo" />
        Remember me
      </label>
      <label className="flex items-center gap-3 text-muted-foreground">
        <Checkbox name="checkbox-demo" disabled />
        Disabled
      </label>
    </div>
  );
}

export function SelectDemo() {
  return (
    <div className="mx-auto grid max-w-xs gap-2">
      <Label htmlFor="select-demo">Sort by</Label>
      <Select id="select-demo" defaultValue="newest">
        <option value="featured">Featured</option>
        <option value="newest">Newest</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
      </Select>
    </div>
  );
}

export { TabsDemo };

export function PaginationDemo() {
  return (
    <Pagination>
      <PaginationList>
        <PaginationItem>
          <PaginationPrevious href="#" />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#">1</PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#" active>
            2
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#">3</PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationEllipsis />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext href="#" />
        </PaginationItem>
      </PaginationList>
    </Pagination>
  );
}

export function AvatarDemo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <Avatar size="lg" src="/people/xzit.webp" alt="Xzit" />
      <Avatar fallback="MR" />
      <Avatar size="sm" />
      <AvatarGroup>
        <Avatar src="/people/xzit.webp" alt="Xzit" />
        <Avatar fallback="MR" />
        <Avatar fallback="JK" />
        <Avatar fallback="+5" />
      </AvatarGroup>
    </div>
  );
}

export function ToggleGroupDemo() {
  return (
    <fieldset className="mx-auto w-fit">
      <legend className="mb-3 text-sm font-medium text-foreground">Size</legend>
      <ToggleGroup name="size" defaultValue="M">
        {["XS", "S", "M", "L", "XL"].map((size) => (
          <ToggleGroupItem key={size} value={size} disabled={size === "XL"}>
            {size}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </fieldset>
  );
}

export function NumberFieldDemo() {
  return (
    <div className="mx-auto flex w-fit flex-col gap-2">
      <Label htmlFor="guests">Guests</Label>
      <NumberField id="guests" name="guests" min={1} max={8} defaultValue={2} />
    </div>
  );
}

export function ProductFormDemo() {
  return (
    <div className="mx-auto flex w-fit flex-col gap-6">
      <ProductProvider
        options={[
          { label: "Color", name: "color", values: ["Black", "White"] },
          { label: "Size", name: "size", values: ["S", "M", "L"] },
        ]}
        variants={[
          { id: "black-s", options: { color: "Black", size: "S" }, price: "$48.00" },
          { id: "black-m", options: { color: "Black", size: "M" }, price: "$52.00", available: false },
          { id: "white-s", options: { color: "White", size: "S" }, price: "$48.00" },
          { id: "white-m", options: { color: "White", size: "M" }, price: "$42.00", compareAtPrice: "$52.00" },
          { id: "black-l", options: { color: "Black", size: "L" }, available: false },
        ]}
        plans={[
          { id: "once", label: "One-time purchase" },
          { id: "month", label: "Every month", price: "$38.00", note: "Cancel anytime." },
          { id: "year", label: "Every year", price: "$380.00", note: "Two months free." },
        ]}
      >
        <ProductPrice price="$48.00" />
        <ProductForm>
          <ProductOptions />
          <ProductPlans />
          <ProductSubmit>Add to cart</ProductSubmit>
        </ProductForm>
      </ProductProvider>
    </div>
  );
}

export function ItemDemo() {
  return (
    <ItemGroup className="mx-auto w-full max-w-md">
      {["First item", "Second item", "Third item"].map((title) => (
        <Item key={title} as="li" className="items-center">
          <ItemMedia size="sm">
            <Placeholder />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{title}</ItemTitle>
            <ItemDescription>Short text about it.</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button variant="outline" size="sm">
              View
            </Button>
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  );
}

export function SummaryDemo() {
  return (
    <Summary
      className="mx-auto w-full max-w-xs"
      rows={[
        { label: "Subtotal", value: "$120.00" },
        { label: "Shipping", value: "$8.00" },
      ]}
      total="$128.00"
    />
  );
}

export function CartFormDemo() {
  const item = { id: "1", name: "Product name", price: "$48.00", total: "$96.00", quantity: 2 };
  return (
    <div className="mx-auto flex w-full max-w-xs flex-col gap-6">
      <div className="flex items-center justify-between">
        <CartQuantity item={item} />
        <CartRemove item={item} />
      </div>
      <CartDiscount discount={{ label: "Discount code", applyLabel: "Apply", codes: ["WELCOME"] }} />
    </div>
  );
}

export function FieldDemo() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
      <Field label="Name" description="As it should appear on the order.">
        <Input name="name" autoComplete="off" />
      </Field>
      <Field label="Email" error="Write an email such as name@example.com.">
        <Input name="email" type="email" defaultValue="name@" autoComplete="off" />
      </Field>
    </div>
  );
}
