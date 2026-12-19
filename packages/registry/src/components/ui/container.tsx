import * as React from "react";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "max-w-3xl",
  md: "max-w-5xl",
  lg: "max-w-6xl",
  xl: "max-w-7xl",
};

export type ContainerSize = keyof typeof sizes;

export interface ContainerStyleProps {
  /**
   * Largest width of the content: `sm` 48rem, `md` 64rem, `lg` 72rem, `xl` 80rem.
   * @defaultValue "lg"
   */
  size?: ContainerSize;
}

export function Container({ size = "lg", className, ...props }: React.ComponentProps<"div"> & ContainerStyleProps) {
  return (
    <div
      data-slot="container"
      className={cn("mx-auto w-full px-4 sm:px-6 lg:px-8", sizes[size], className)}
      {...props}
    />
  );
}
