"use client";

/** Share button and dialog for the owner's profile: turns the public page on or off, and has its link. */

import { useState } from "react";
import { Check, Copy, ExternalLink, Share2 } from "lucide-react";
import { TextField } from "@/components/app/blocks";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { HANDLE_MAX, cleanHandle, handleProblem, type Profile } from "@/lib/profile";
import { saveProfile } from "./EditProfile";

export function ShareProfile({ profile: p, onChange, className }: { profile: Profile; onChange: (changes: Pick<Profile, "handle" | "publicProfile">) => void; className?: string }) {
  const [typed, setTyped] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const isPublic = p.publicProfile && !!p.handle;
  const url = isPublic ? `${window.location.origin}/u/${p.handle}` : "";
  const newHandle = typed ?? p.suggestedHandle ?? "";

  const toggle = async () => {
    const handle = p.handle ?? cleanHandle(newHandle);
    const problem = p.handle ? "" : handleProblem(handle);
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      const saved = await saveProfile({ publicProfile: !isPublic, ...(p.handle ? {} : { handle }) });
      onChange({ handle: saved.handle, publicProfile: saved.publicProfile });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    }
    setBusy(false);
  };

  const copy = async () => {
    setError("");
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Your browser didn't allow copying. Select the link instead.");
    }
  };

  return (
    <Dialog onOpenChange={() => setError("")}>
      <DialogTrigger asChild>
        <Button className={className}>
          <Share2 /> Share
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Share your profile</DialogTitle>
          <DialogDescription>{isPublic ? "Your profile is public. Anyone with this link can see it." : "Your profile is private. Turn on sharing to get a link anyone can open."}</DialogDescription>
        </DialogHeader>

        {isPublic ? (
          <div className="flex gap-2">
            <Input readOnly value={url} aria-label="Profile link" onFocus={(e) => e.target.select()} />
            <Button onClick={copy} className="shrink-0">
              {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        ) : p.handle ? null : (
          <TextField
            label="Username"
            hint={`Your link will be ${typeof window === "undefined" ? "" : window.location.host}/u/${cleanHandle(newHandle) || "username"}`}
            value={newHandle}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void toggle();
            }}
            maxLength={HANDLE_MAX + 1}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        )}

        <dl className="m-0 grid gap-2 rounded-lg border bg-muted/40 p-3 text-[12px] leading-[1.5] [&_dd]:m-0 [&_dd]:text-muted-foreground [&_dt]:font-medium [&_dt]:text-foreground">
          <div>
            <dt>Visitors see</dt>
            <dd>Your name, role, location and links, average and best scores, badges, streaks, the days you practised, and skills you do well in or added yourself.</dd>
          </div>
          <div>
            <dt>Only you see</dt>
            <dd>Your email, your answers and reports, recent interviews, and which skills need work.</dd>
          </div>
        </dl>

        {error ? (
          <p role="alert" className="m-0 text-[13px] text-destructive">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          {isPublic ? (
            <Button asChild variant="outline">
              <a href={url} target="_blank" rel="noopener noreferrer">
                <ExternalLink /> Open it
              </a>
            </Button>
          ) : null}
          <Button variant={isPublic ? "ghost" : "default"} onClick={toggle} loading={busy} className={isPublic ? "order-first text-muted-foreground" : undefined}>
            {isPublic ? "Turn off sharing" : "Turn on sharing"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
