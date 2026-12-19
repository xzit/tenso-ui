import { NotFoundPage } from "~/components/not-found-page";

/** Shown when a docs route calls notFound(), such as /docs/<unknown-page>. */
export default function NotFound() {
  return <NotFoundPage />;
}
