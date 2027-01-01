import type { Metadata } from "next";
import Link from "next/link";
import { MessagePage } from "@/components/app/MessagePage";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found · DevPrep" };

export default function NotFound() {
  return (
    <MessagePage title="This page" sub="doesn't exist." body="The link may be old, or there's a typing mistake in the address.">
      <Button asChild size="lg">
        <Link href="/dashboard">Open DevPrep</Link>
      </Button>
      <Button asChild size="lg" variant="outline">
        <Link href="/">Home page</Link>
      </Button>
    </MessagePage>
  );
}
