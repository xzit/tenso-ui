"use client";

import * as React from "react";
import { buttonClass } from "@/components/ui/button";

export interface AutoFormOwnProps {
  /**
   * Milliseconds to wait after a change, so quick clicks on a number field send one form.
   * @defaultValue 400
   */
  delay?: number;
  /**
   * Text of the button shown when the browser has no JavaScript.
   * @defaultValue "Apply"
   */
  submitLabel?: string;
}

/**
 * A `<form>` that sends itself when one of its fields changes, for sort menus, filters and quantities. It listens for
 * the browser's `change` event, which waits until typing ends, and also hears fields linked with the `form` attribute.
 */
export function AutoForm({
  delay = 400,
  submitLabel = "Apply",
  children,
  onSubmit,
  onReset,
  ref,
  ...props
}: React.ComponentProps<"form"> & AutoFormOwnProps) {
  const formRef = React.useRef<HTMLFormElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  // Whether the reader has changed something since the form was last sent.
  const edited = React.useRef(false);

  React.useImperativeHandle(ref, () => formRef.current!);

  React.useEffect(() => {
    const onChange = (event: Event) => {
      const form = formRef.current;
      if (!form || (event.target as HTMLInputElement).form !== form) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = undefined;
        // Checked here because requestSubmit() would show an error bubble the reader didn't ask for.
        if (form.isConnected && form.checkValidity()) form.requestSubmit();
      }, delay);
    };
    const onInput = (event: Event) => {
      if ((event.target as HTMLInputElement).form === formRef.current) edited.current = true;
    };
    // Another form, such as the checkout, must not go ahead of a change that is still waiting.
    const onOtherSubmit = (event: Event) => {
      const form = formRef.current;
      if (!form || event.target === form || timer.current === undefined) return;
      clearTimeout(timer.current);
      timer.current = undefined;
      if (form.checkValidity()) form.requestSubmit();
    };
    document.addEventListener("change", onChange);
    document.addEventListener("input", onInput);
    document.addEventListener("submit", onOtherSubmit, true);
    return () => {
      document.removeEventListener("change", onChange);
      document.removeEventListener("input", onInput);
      document.removeEventListener("submit", onOtherSubmit, true);
      clearTimeout(timer.current);
    };
  }, [delay]);

  // Going back shows the page as it was left, with the change that sent the form. Its fields go back to what the page shows.
  React.useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      clearTimeout(timer.current);
      timer.current = undefined;
      edited.current = false;
      formRef.current?.reset();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  return (
    <form
      ref={formRef}
      // The same when the browser loads the page again and fills the fields in by itself.
      autoComplete="off"
      data-slot="auto-form"
      onSubmit={(event) => {
        clearTimeout(timer.current);
        timer.current = undefined;
        edited.current = false;
        onSubmit?.(event);
      }}
      // React resets a form after its server action. Keep what the reader changed or is typing meanwhile.
      onReset={(event) => {
        if (timer.current !== undefined || edited.current) event.preventDefault();
        onReset?.(event);
      }}
      {...props}
    >
      {children}
      <noscript>
        <button data-slot="auto-form-submit" type="submit" className={buttonClass({ variant: "outline", size: "sm" })}>
          {submitLabel}
        </button>
      </noscript>
    </form>
  );
}
