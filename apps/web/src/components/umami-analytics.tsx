import Script from "next/script";

/**
 * Umami tracker for the docs site. Renders nothing until both the website ID
 * and the script URL are set, so local runs and forks stay out of the stats.
 * Only uses tracker options that exist in Umami v2 and v3.
 */
export function UmamiAnalytics() {
  const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
  const scriptUrl = process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL;
  if (!websiteId || !scriptUrl) return null;

  return (
    <Script
      src={scriptUrl}
      data-website-id={websiteId}
      data-host-url={process.env.NEXT_PUBLIC_UMAMI_HOST_URL || undefined}
      data-domains={process.env.NEXT_PUBLIC_UMAMI_DOMAINS || undefined}
    />
  );
}
