"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { contactSupport, SUPPORT_MIN } from "@/lib/account";
import { ApiError } from "@/lib/api";
import { CONTACT_EMAIL } from "@/lib/site";

/** "Report a problem": one message to the people who run DevPrep. They read it on the admin page. */
export function ReportProblem({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  // Out here so that closing the window by accident doesn't lose what was written
  const [message, setMessage] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="font-sans sm:max-w-[440px]">
        <Report message={message} onMessage={setMessage} />
      </DialogContent>
    </Dialog>
  );
}

function Report({ message, onMessage }: { message: string; onMessage: (message: string) => void }) {
  const [state, setState] = useState<"writing" | "sending" | "sent">("writing");
  const [error, setError] = useState("");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (message.trim().length < SUPPORT_MIN) return setError("Please write a little more, so that we can find it.");
    setError("");
    setState("sending");
    try {
      await contactSupport("bug", message.trim());
      onMessage("");
      setState("sent");
    } catch (err) {
      setError(`${err instanceof ApiError ? err.message : "That didn't work."} You can also write to ${CONTACT_EMAIL}.`);
      setState("writing");
    }
  };

  if (state === "sent") {
    return (
      <>
        <DialogHeader>
          <DialogTitle>Thank you</DialogTitle>
          <DialogDescription className="leading-5">We got your message. If we need to know more, we&rsquo;ll write to your email address.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Close</Button>
          </DialogClose>
        </DialogFooter>
      </>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Report a problem</DialogTitle>
        <DialogDescription className="leading-5">Tell us what went wrong. We read every message.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-2">
        <Textarea
          autoFocus
          value={message}
          onChange={(e) => {
            onMessage(e.target.value);
            setError("");
          }}
          maxLength={4000}
          placeholder="For example: Zara stopped talking after my second answer."
          aria-label="What went wrong"
          aria-invalid={!!error}
          aria-describedby="report-note"
          className="max-h-[40dvh] min-h-28 text-[14px]"
        />
        {error ? (
          <p role="alert" className="m-0 text-[12px] leading-[18px] text-destructive">
            {error}
          </p>
        ) : null}
        <p id="report-note" className="m-0 text-[12px] leading-[18px] text-muted-foreground">
          The page you&rsquo;re on and the name of your browser are sent too.
        </p>
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">Cancel</Button>
        </DialogClose>
        <Button type="submit" loading={state === "sending"}>
          Send
        </Button>
      </DialogFooter>
    </form>
  );
}
