"use client";

/** The owner's two forms: their details, and the skills they add by hand. */

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ErrorNote, SelectField, TagInput, TextField } from "@/components/app/blocks";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ROLES, roleSlug } from "@/data/roles";
import { setStoredName } from "@/hooks/useAccount";
import { NAME_MAX, NAME_MIN, updateName } from "@/lib/account";
import { ApiError } from "@/lib/api";
import { levelLabel } from "@/lib/interview/report";
import { HANDLE_MAX, SKILLS_MAX, cleanHandle, handleProblem, type Profile } from "@/lib/profile";
import { saveSettings, type Level, type UserSettings } from "@/lib/settings";

const NONE = "none"; // a select can't have an empty value
const LEVELS: Level[] = ["fresher", "mid-level", "senior"];
const errorText = (err: unknown) => (err instanceof ApiError ? err.message : "Couldn't save. Please try again.");

/** Saves profile fields, and the time zone their days are counted in on the public page. */
export const saveProfile = (changes: Partial<UserSettings>) => saveSettings({ ...changes, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });

interface FormProps {
  profile: Profile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Puts the focus back on the button that opened the dialog. */
  returnFocus: () => void;
  /** Loads the profile again; the dialog closes once the new one is there. */
  onSaved: () => Promise<void>;
}

export function EditProfileDialog({ open, onOpenChange, returnFocus, ...rest }: FormProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]" onCloseAutoFocus={returnFocus}>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>Only your name is needed. Leave out anything you don&rsquo;t want to show.</DialogDescription>
        </DialogHeader>
        <DetailsForm onOpenChange={onOpenChange} {...rest} />
      </DialogContent>
    </Dialog>
  );
}

// Mounted with the dialog, so it always starts from the saved profile
function DetailsForm({ profile: p, onOpenChange, onSaved }: Omit<FormProps, "open" | "returnFocus">) {
  const [form, setForm] = useState({
    name: p.name,
    handle: p.handle ?? p.suggestedHandle ?? "",
    location: p.location ?? "",
    targetRole: p.targetRole ?? NONE,
    level: (p.level ?? NONE) as string,
    githubUrl: p.githubUrl ?? "",
    linkedinUrl: p.linkedinUrl ?? "",
    portfolioUrl: p.portfolioUrl ?? "",
  });
  const [errors, setErrors] = useState<{ name?: string; handle?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);
  const text = (key: "name" | "handle" | "location" | "githubUrl" | "linkedinUrl" | "portfolioUrl") => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const name = form.name.trim().replace(/\s+/g, " ");
    const handle = cleanHandle(form.handle);
    const found: typeof errors = {};
    if (name.length < NAME_MIN || name.length > NAME_MAX) found.name = `Use ${NAME_MIN} to ${NAME_MAX} characters.`;
    // The username can stay empty until there is one
    if (handle || p.handle) found.handle = handleProblem(handle) || undefined;
    setErrors(found);
    if (found.name || found.handle) return;

    setSaving(true);
    try {
      await saveProfile({
        ...(handle ? { handle } : {}),
        location: form.location.trim() || null,
        targetRole: form.targetRole === NONE ? null : form.targetRole,
        level: form.level === NONE ? null : (form.level as Level),
        githubUrl: form.githubUrl.trim() || null,
        linkedinUrl: form.linkedinUrl.trim() || null,
        portfolioUrl: form.portfolioUrl.trim() || null,
      });
      if (name !== p.name) setStoredName(await updateName(name));
      await onSaved();
      toast.success("Profile saved.");
      onOpenChange(false);
    } catch (err) {
      const message = errorText(err);
      setErrors(/username/i.test(message) ? { handle: message } : { form: message });
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <TextField label="Name" error={errors.name} maxLength={NAME_MAX} autoComplete="name" {...text("name")} />
        <TextField
          label="Username"
          error={errors.handle}
          hint={p.publicProfile ? "Changing it breaks the link you shared." : "It goes in your profile link."}
          maxLength={HANDLE_MAX + 1}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          {...text("handle")}
        />
        <SelectField label="Target role" value={form.targetRole} onChange={(targetRole) => setForm((f) => ({ ...f, targetRole }))} options={[{ value: NONE, label: "Not set" }, ...ROLES.map((r) => ({ value: roleSlug(r.title), label: r.title }))]} />
        <SelectField label="Level" value={form.level} onChange={(level) => setForm((f) => ({ ...f, level }))} options={[{ value: NONE, label: "Not set" }, ...LEVELS.map((l) => ({ value: l, label: levelLabel(l) }))]} />
        <TextField label="Location" placeholder="Pune, India" maxLength={60} autoComplete="off" {...text("location")} />
        <TextField label="Website" placeholder="yourname.dev" inputMode="url" maxLength={300} autoComplete="url" {...text("portfolioUrl")} />
        <TextField label="GitHub" placeholder="github.com/yourname" inputMode="url" maxLength={300} autoComplete="off" {...text("githubUrl")} />
        <TextField label="LinkedIn" placeholder="linkedin.com/in/yourname" inputMode="url" maxLength={300} autoComplete="off" {...text("linkedinUrl")} />
      </div>
      {errors.form ? <ErrorNote>{errors.form}</ErrorNote> : null}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EditSkillsDialog({ open, onOpenChange, returnFocus, ...rest }: FormProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]" onCloseAutoFocus={returnFocus}>
        <DialogHeader>
          <DialogTitle>Your skills</DialogTitle>
          <DialogDescription>Add what you know or are learning. Interview answers fill in the score, and skills you&rsquo;re asked about show up on their own.</DialogDescription>
        </DialogHeader>
        <SkillsForm onOpenChange={onOpenChange} {...rest} />
      </DialogContent>
    </Dialog>
  );
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function SkillsForm({ profile: p, onOpenChange, onSaved }: Omit<FormProps, "open" | "returnFocus">) {
  const [skills, setSkills] = useState(p.addedSkills);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const role = ROLES.find((r) => roleSlug(r.title) === p.targetRole);
  const ideas = (role?.skills ?? []).filter((s) => !skills.some((k) => same(k, s)) && !p.skills.some((k) => same(k.name, s)));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (skills.length > SKILLS_MAX) return setError(`Add at most ${SKILLS_MAX} skills.`);
    setError("");
    setSaving(true);
    try {
      await saveProfile({ skills });
      await onSaved();
      toast.success("Skills saved.");
      onOpenChange(false);
    } catch (err) {
      setError(errorText(err));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <div className="grid gap-2">
        <TagInput value={skills} onChange={setSkills} aria-label="Skills" placeholder={skills.length ? "Add another" : "React, SQL, Docker"} />
        <p className="m-0 text-[11px] text-muted-foreground">Press Enter or a comma after each one.</p>
      </div>
      {role && ideas.length ? (
        <div>
          <p className="m-0 text-[12px] text-muted-foreground">Asked for by {role.title} interviews</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {ideas.map((s) => (
              <Button key={s} type="button" variant="outline" size="sm" onClick={() => setSkills((k) => [...k, s])}>
                + {s}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}
