import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Media } from "@/components/ui/media";
import { NumberField } from "@/components/ui/number-field";
import { Pagination, PaginationEllipsis, PaginationItem, PaginationList } from "@/components/ui/pagination";
import {
  ProductForm,
  ProductOptions,
  ProductPlans,
  ProductPrice,
  ProductProvider,
  ProductSubmit,
} from "@/components/ui/product-form";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { data } from "./product";

/** The same page as site/pages/primitives.astro, in React. */
export function Primitives() {
  return (
    <>
      <Alert variant="destructive" className="mt-4">
        <AlertTitle>Title</AlertTitle>
        <AlertDescription>Text</AlertDescription>
        <AlertAction>
          <Button variant="outline" size="sm">
            Retry
          </Button>
        </AlertAction>
      </Alert>
      <Avatar src="/a.png" alt="Ana" size="lg" />
      <Avatar alt="Ana" />
      <Checkbox name="terms" defaultChecked />
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent side="left">
          <DialogTitle>Title</DialogTitle>
          <DialogDescription>Text</DialogDescription>
        </DialogContent>
      </Dialog>
      <Field label="Email" description="Work email" error="Wrong" end={<Button>Send</Button>}>
        <Input name="email" />
      </Field>
      <Media source={{ src: "/a.png", alt: "Photo", width: 10, height: 20 }} className="aspect-square" />
      <NumberField name="quantity" defaultValue={2} disabled />
      <Pagination>
        <PaginationList>
          <PaginationItem>
            <PaginationEllipsis />
          </PaginationItem>
        </PaginationList>
      </Pagination>
      <Separator orientation="vertical" decorative={false} />
      <Textarea defaultValue={"Two\nlines"} />
      <ThemeToggle />
      <ProductProvider {...data}>
        <ProductPrice price="$1" />
        <ProductForm productId="p1" action="/cart">
          <ProductOptions />
          <ProductPlans />
          <ProductSubmit>Add</ProductSubmit>
        </ProductForm>
      </ProductProvider>
    </>
  );
}
