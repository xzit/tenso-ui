import { HomeLayout } from "@fumadocs/base-ui/layouts/home";
import Link from "next/link";
import { SiteFooter } from "~/components/site-footer";
import { baseOptions } from "~/lib/layout.shared";

/** 404 content inside the Home layout, shared by the global 404 and the docs not-found page. */
export function NotFoundPage() {
  return (
    <HomeLayout {...baseOptions()}>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-6 px-6 py-32 text-center">
        <p className="font-mono text-sm text-fd-muted-foreground">404</p>
        <h1 className="text-4xl font-semibold tracking-tight">Page not found</h1>
        <p className="text-lg text-fd-muted-foreground">
          This page doesn't exist or has moved. The docs list every primitive and block.
        </p>
        <div className="flex gap-3">
          <Link
            href="/docs"
            className="rounded-full bg-fd-primary px-5 py-2 text-sm font-medium text-fd-primary-foreground"
          >
            Go to the docs
          </Link>
          <Link href="/" className="rounded-full border px-5 py-2 text-sm font-medium">
            Home
          </Link>
        </div>
      </main>
      <SiteFooter />
    </HomeLayout>
  );
}
