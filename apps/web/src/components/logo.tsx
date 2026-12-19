import type { SVGProps } from "react";

/**
 * tenso/ui brand mark. It fills with currentColor, so it follows the text color in light and dark mode.
 */
export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 8 8" fill="currentColor" fillRule="evenodd" clipRule="evenodd" aria-hidden="true" {...props}>
      <path d="M5.414 5 2.421 7.993H1.007V6.579L2.586 5H0V3h8v2H5.414ZM8 0v1L7 2H0V0h8Z" />
    </svg>
  );
}
