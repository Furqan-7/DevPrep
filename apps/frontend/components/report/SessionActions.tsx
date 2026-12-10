"use client";

/**
 * The "…" menu on an interview in Reports and on the overview: continue an unfinished
 * interview, open its report, practise the role again, or delete it.
 */

import { useState } from "react";
import Link from "next/link";
import { Ellipsis, FileChartColumn, Loader2, Play, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ApiError } from "@/lib/api";
import { canResume, deleteSession, resumeHref, roleTitle, type SessionSummary } from "@/lib/interview/report";
import { cn } from "@/lib/utils";

export function SessionActions({ s, onDeleted, className }: { s: SessionSummary; onDeleted: (id: number) => void; className?: string }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const title = roleTitle(s.role);
  const resumable = canResume(s);

  const remove = async () => {
    setDeleting(true);
    try {
      await deleteSession(s.id);
      setConfirming(false);
      onDeleted(s.id);
      toast.success("Interview deleted.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't delete this interview.");
    }
    setDeleting(false);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${title} interview`} className={cn("text-white/40 hover:text-white", className)}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[200px] border-white/10">
          {resumable ? (
            <DropdownMenuItem asChild>
              <Link href={resumeHref(s)}>
                <Play /> Resume interview
              </Link>
            </DropdownMenuItem>
          ) : null}
          {s.answered > 0 ? (
            <DropdownMenuItem asChild>
              <Link href={`/dashboard/reports/${s.id}`}>
                <FileChartColumn /> {s.overallScore !== null ? "Open report" : "Get report"}
              </Link>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/ai-interview/${s.role}`}>
              <RotateCcw /> Practise this role again
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirming(true)}>
            <Trash2 /> Delete interview
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirming} onOpenChange={(o) => !deleting && setConfirming(o)}>
        <DialogContent className="border-white/10 sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Delete this interview?</DialogTitle>
            <DialogDescription>
              Your {title} interview, its answers{s.overallScore !== null ? ", its report and any share link" : ""} are deleted for good. Your overview stats update to match.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={remove} disabled={deleting}>
              {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />} Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
