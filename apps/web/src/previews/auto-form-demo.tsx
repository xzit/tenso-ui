"use client";

import * as React from "react";
import { AutoForm } from "@/components/ui/auto-form";
import { Select } from "@/components/ui/select";

export function AutoFormDemo() {
  const [sent, setSent] = React.useState("Nothing sent yet");
  return (
    <AutoForm
      className="mx-auto flex w-56 flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(`Sent sort=${new FormData(event.currentTarget).get("sort")}`);
      }}
    >
      <Select name="sort" aria-label="Sort">
        <option value="featured">Featured</option>
        <option value="newest">Newest</option>
        <option value="price-asc">Price: low to high</option>
      </Select>
      <p className="text-center text-sm text-muted-foreground" aria-live="polite">
        {sent}
      </p>
    </AutoForm>
  );
}
