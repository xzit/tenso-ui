"use client";

import * as React from "react";
import { buttonClass } from "@/components/ui/button";

export interface AutoFormOwnProps {
  /**
   * Text of the button shown when the browser has no JavaScript.
   * @defaultValue "Apply"
   */
  submitLabel?: string;
}

// Some browsers report every option the arrow keys pass over in a closed select, so it waits for the last one.
const DELAY = 400;

/**
 * A `<form>` that sends itself when one of its fields changes, for sort menus and filters. It also hears fields
 * linked with the `form` attribute.
 */
export function AutoForm({
  submitLabel = "Apply",
  children,
  ref,
  ...props
}: React.ComponentProps<"form"> & AutoFormOwnProps) {
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useImperativeHandle(ref, () => formRef.current!);

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onChange = (event: Event) => {
      if ((event.target as HTMLInputElement).form !== formRef.current) return;
      clearTimeout(timer);
      timer = setTimeout(() => formRef.current?.requestSubmit(), DELAY);
    };
    // Going back shows the page as it was left, with the change that sent the form: put back what the page shows.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) formRef.current?.reset();
    };
    document.addEventListener("change", onChange);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("change", onChange);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  return (
    // autoComplete: the same as onPageShow, when the browser loads the page again and fills the fields in by itself.
    <form ref={formRef} autoComplete="off" data-slot="auto-form" {...props}>
      {children}
      <noscript>
        <button data-slot="auto-form-submit" type="submit" className={buttonClass({ variant: "outline", size: "sm" })}>
          {submitLabel}
        </button>
      </noscript>
    </form>
  );
}
