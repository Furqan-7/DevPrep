"use client";

import { useEffect } from "react";
import { MessagePage } from "@/components/app/MessagePage";
import { Button } from "@/components/ui/button";
import { reportError } from "@/lib/telemetry";

/** Shown in place of a page that broke while it was open. What was saved is on the server, so loading it again is safe. */
export default function ErrorPage({ error }: { error: Error }) {
  useEffect(() => reportError(error), [error]);
  return (
    <MessagePage title="Something broke" sub="on this page." body="It's our mistake, not yours, and we've been told about it. Your saved answers and reports are safe.">
      <Button size="lg" onClick={() => window.location.reload()}>
        Load it again
      </Button>
      {/* Not a <Link>: a full load also gets rid of whatever broke */}
      <Button asChild size="lg" variant="outline">
        <a href="/dashboard">Back to overview</a>
      </Button>
    </MessagePage>
  );
}
