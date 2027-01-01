"use client";

/** The signed-in user's own profile: their details and skills on the left, their practice on the right. */

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Globe, Lock, Mic, Pencil } from "lucide-react";
import { EmptyState, panel } from "@/components/app/AppPage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSignedIn } from "@/hooks/useSignedIn";
import { ApiError, signInHref } from "@/lib/api";
import { canResume, resumeHref } from "@/lib/interview/report";
import { getProfile, type Profile } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { BadgesCard, CodingCard, ScoresCard } from "./Cards";
import { EditProfileDialog, EditSkillsDialog } from "./EditProfile";
import { InterviewRows } from "./InterviewRows";
import { PersonCard, groupSkills } from "./PersonCard";
import { ShareProfile } from "./ShareProfile";
import { YearGraph } from "./YearGraph";

const frame = "@container mx-auto w-full max-w-[1180px] px-4 py-6 text-foreground md:px-6";
const TAB = "group-data-[variant=default]/tabs-list:px-3 group-data-[variant=default]/tabs-list:py-1.5 group-data-[variant=default]/tabs-list:text-[13px] data-[state=active]:font-medium";
const textButton = "cursor-pointer rounded text-[12px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

export function ProfileView() {
  const router = useRouter();
  const signedIn = useSignedIn();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    getProfile()
      .then(setProfile)
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.kind === "auth") return router.replace(signInHref("/dashboard/profile"));
        setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      });
  }, [router]);

  useEffect(() => {
    if (signedIn) load();
    else if (signedIn === false) router.replace(signInHref("/dashboard/profile"));
  }, [signedIn, load, router]);

  return (
    <main className={frame}>
      <Toaster position="bottom-center" />
      {profile ? (
        <Loaded profile={profile} onChange={(changes) => setProfile({ ...profile, ...changes })} reload={async () => setProfile(await getProfile())} />
      ) : error ? (
        <div className={panel}>
          <EmptyState title="We couldn't load your profile" body={error}>
            <Button variant="outline" onClick={load}>
              Try again
            </Button>
          </EmptyState>
        </div>
      ) : (
        <div aria-busy="true" className="grid gap-4 @4xl:grid-cols-[248px_minmax(0,1fr)]">
          <span className="sr-only">Loading your profile</span>
          <Skeleton className="h-[420px] rounded-xl" />
          <div className="grid content-start gap-4">
            <div className="grid gap-4 @4xl:grid-cols-3">
              <Skeleton className="h-[232px] rounded-xl" />
              <Skeleton className="h-[232px] rounded-xl" />
              <Skeleton className="h-[232px] rounded-xl" />
            </div>
            <Skeleton className="h-[206px] rounded-xl" />
            <Skeleton className="h-[320px] rounded-xl" />
          </div>
        </div>
      )}
    </main>
  );
}

function Loaded({ profile: p, onChange, reload }: { profile: Profile; onChange: (changes: Partial<Profile>) => void; reload: () => Promise<void> }) {
  const [editing, setEditing] = useState<"details" | "skills" | null>(null);
  const opener = useRef<HTMLElement>(null);
  const edit = (what: "details" | "skills") => (e: MouseEvent<HTMLElement>) => {
    opener.current = e.currentTarget;
    setEditing(what);
  };
  const dialog = { profile: p, onSaved: reload, onOpenChange: (o: boolean) => !o && setEditing(null), returnFocus: () => opener.current?.focus() };
  const bare = !p.location && !p.githubUrl && !p.linkedinUrl && !p.portfolioUrl;
  const reportHref = (id: number) => `/dashboard/reports/${id}`;

  return (
    <div className="grid items-start gap-4 @4xl:grid-cols-[248px_minmax(0,1fr)]">
      <PersonCard
        profile={p}
        skillGroups={groupSkills(p.skills, "Not tested yet")}
        className="@2xl:@max-4xl:grid @2xl:@max-4xl:grid-cols-2 @2xl:@max-4xl:gap-4"
        actions={
          <>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" className="flex-1 px-0" onClick={edit("details")}>
                <Pencil /> Edit profile
              </Button>
              <ShareProfile profile={p} onChange={onChange} className="flex-1 px-0" />
            </div>
            <p className="m-0 mt-2.5 flex items-center gap-1.5 text-[11px] text-muted-foreground [&_svg]:size-3">
              {p.publicProfile ? (
                <>
                  <Globe aria-hidden /> Public to anyone with the link
                </>
              ) : (
                <>
                  <Lock aria-hidden /> Only you can see this page
                </>
              )}
            </p>
          </>
        }
        about={
          bare ? (
            <button type="button" onClick={edit("details")} className={cn(textButton, "mt-4")}>
              + Add your location and links
            </button>
          ) : null
        }
        skillsAside={
          <button type="button" onClick={edit("skills")} aria-label="Edit skills" className={textButton}>
            {p.addedSkills.length ? "Edit" : "Add"}
          </button>
        }
      />

      <div className="@container grid min-w-0 gap-4">
        <div className="grid gap-4 @md:grid-cols-2 @[40rem]:grid-cols-3">
          <ScoresCard scores={p.scores} className="@md:col-span-2 @[40rem]:col-span-1" />
          <CodingCard coding={p.coding} />
          <BadgesCard badges={p.badges} today={p.today} next={p.next} own />
        </div>
        <YearGraph profile={p} />

        <Tabs defaultValue="recent" className="gap-0 rounded-xl border bg-card p-2">
          <div className="flex items-center justify-between gap-2 pb-2">
            <TabsList className="border-0 bg-transparent p-0">
              <TabsTrigger value="recent" className={TAB}>
                Recent interviews
              </TabsTrigger>
              <TabsTrigger value="best" className={TAB}>
                Best scores
              </TabsTrigger>
            </TabsList>
            <Link href="/dashboard/reports" className={cn(textButton, "flex shrink-0 items-center gap-0.5 pr-2")}>
              <span className="hidden @md:inline">All reports</span>
              <span className="@md:hidden">All</span> <ChevronRight className="size-3.5" />
            </Link>
          </div>
          <TabsContent value="recent">
            {p.recent.length ? (
              <InterviewRows rows={p.recent} today={p.today} hrefOf={(r) => (canResume({ status: r.status, overallScore: r.score }) ? resumeHref(r) : reportHref(r.id))} />
            ) : (
              <EmptyState title="No interviews yet" body="Your first one starts your graph, your skills and your badges.">
                <Button asChild variant="outline">
                  <Link href="/dashboard/ai-interview">
                    <Mic /> Start an interview
                  </Link>
                </Button>
              </EmptyState>
            )}
          </TabsContent>
          <TabsContent value="best">
            {p.best.length ? <InterviewRows rows={p.best} today={p.today} hrefOf={(r) => reportHref(r.id)} /> : <EmptyState title="No scores yet" body="Your best interviews show up here once you have a report." />}
          </TabsContent>
        </Tabs>
      </div>

      <EditProfileDialog {...dialog} open={editing === "details"} />
      <EditSkillsDialog {...dialog} open={editing === "skills"} />
    </div>
  );
}
