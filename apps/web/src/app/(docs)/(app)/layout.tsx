import { HomeLayout } from "@fumadocs/base-ui/layouts/home";
import { baseOptions } from "~/lib/layout.shared";

/** Full-width app layout for /themes and /builder: the site's top bar over a full-height editor. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <HomeLayout {...baseOptions()} className="h-dvh overflow-hidden [--fd-layout-width:100%]">
      {children}
    </HomeLayout>
  );
}
