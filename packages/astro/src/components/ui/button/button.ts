import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  secondary: "bg-muted text-foreground hover:bg-muted-hover active:bg-muted-active",
  outline:
    "border-(length:--border-width-control) border-input bg-background text-foreground hover:bg-muted active:bg-muted-hover focus-visible:-outline-offset-1",
  ghost: "text-foreground hover:bg-muted active:bg-muted-hover focus-visible:-outline-offset-1",
  link: "text-foreground underline-offset-4 hover:underline",
};

const sizes = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
  icon: "size-10",
};

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

export interface ButtonStyleProps {
  /**
   * Look of the button. `primary` is a solid fill in the theme color, `secondary` a soft gray one.
   * @defaultValue "primary"
   */
  variant?: ButtonVariant;
  /**
   * Height and padding. `icon` is a square for a button with only an icon.
   * @defaultValue "md"
   */
  size?: ButtonSize;
}

export function buttonClass({
  variant = "primary",
  size = "md",
  class: className,
}: ButtonStyleProps & { class?: string | null | undefined } = {}) {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap transition-colors",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
    variants[variant],
    sizes[size],
    className,
  );
}
