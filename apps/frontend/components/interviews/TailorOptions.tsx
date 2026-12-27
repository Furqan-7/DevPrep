"use client";

/**
 * Optional tailoring for an interview, shown in the role brief's start panel: questions
 * about the saved resume, and/or steered toward a target job's description.
 */

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";

export const MIN_JOB_CHARS = 80;

export function TailorOptions({
  resumeName,
  useResume,
  onUseResume,
  job,
  onJob,
}: {
  resumeName: string | null | undefined; // undefined while loading, null when none is saved
  useResume: boolean;
  onUseResume: (v: boolean) => void;
  job: string | null; // target job description, null when not added
  onJob: (job: string | null) => void;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-2">
      <span className="text-[12px] font-medium text-muted-foreground">
        Tailor it <span className="font-normal text-subtle-foreground">· optional</span>
      </span>

      <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-muted/40 px-3 py-2.5 transition-colors hover:border-border-strong has-[:disabled]:cursor-default has-[:disabled]:hover:border-border has-[[data-state=checked]]:border-foreground/50 has-[[data-state=checked]]:bg-accent">
        <Checkbox checked={useResume} onCheckedChange={(v) => onUseResume(v === true)} disabled={!resumeName} className="mt-0.5 border-border-strong data-[state=checked]:border-foreground data-[state=checked]:bg-accent data-[state=checked]:text-foreground" />
        <span className="min-w-0 text-[13px] font-medium leading-[1.4] text-foreground">
          Ask about my resume
          <span className="block text-[12px] font-normal leading-[1.45] text-muted-foreground">
            {resumeName === undefined ? (
              "Checking for a resume…"
            ) : resumeName ? (
              resumeName
            ) : (
              <>
                <Link href="/dashboard/resume" className="text-secondary-foreground underline underline-offset-2 hover:text-foreground">
                  Upload a resume
                </Link>{" "}
                to get questions about your projects
              </>
            )}
          </span>
        </span>
      </label>

      {job !== null || editing ? (
        <div className="rounded-lg border border-border bg-muted/40 p-3">
          <div className="flex items-center justify-between">
            <label htmlFor="target-job" className="text-[13px] font-medium text-foreground">
              Target job description
            </label>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                onJob(null);
              }}
              className="cursor-pointer text-[12px] text-muted-foreground hover:text-foreground"
            >
              Remove
            </button>
          </div>
          <Textarea
            id="target-job"
            value={job ?? ""}
            onChange={(e) => onJob(e.target.value)}
            rows={5}
            maxLength={8000}
            placeholder="Paste the job description and Zara will focus on what it asks for."
            className="mt-2"
          />
        </div>
      ) : (
        <button type="button" onClick={() => setEditing(true)} className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border-strong px-3 py-2.5 text-[13px] text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground">
          <Plus className="size-3.5" /> Add a target job
        </button>
      )}
    </div>
  );
}
