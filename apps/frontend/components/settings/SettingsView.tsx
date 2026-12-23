"use client";

/**
 * Account settings: display name, password (or setting a first one for Google
 * accounts) and deleting the account with all of its data.
 */

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Settings, Trash2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { AppPage, EmptyState, PanelTitle, panel } from "@/components/app/AppPage";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { clearStoredSession, setStoredName } from "@/hooks/useAccount";
import { useSignedIn } from "@/hooks/useSignedIn";
import { changePassword, deleteAccount, getAccount, NAME_MAX, NAME_MIN, PASSWORD_MIN, updateName, type AccountInfo } from "@/lib/account";
import { ApiError, signInHref } from "@/lib/api";
import { cn } from "@/lib/utils";

const errorText = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback);
const inputCls = "h-10 border-white/[0.1] bg-black/20 text-[14px]";

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id} className="text-[13px] text-white/70">
        {label}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-note`} className="m-0 text-[12.5px] text-[#fca5a5]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-note`} className="m-0 text-[12.5px] text-white/40">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SettingsView() {
  const router = useRouter();
  const signedIn = useSignedIn();
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [loadError, setLoadError] = useState("");

  const load = () => {
    setLoadError("");
    getAccount()
      .then(setAccount)
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.kind === "auth") router.replace(signInHref("/dashboard/settings"));
        else setLoadError(errorText(err, "Couldn't load your account."));
      });
  };

  useEffect(() => {
    if (signedIn) load();
    else if (signedIn === false) router.replace(signInHref("/dashboard/settings"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  return (
    <AppPage icon={Settings} title="Settings" description="Your name, password, and your account and data.">
      <Toaster position="bottom-center" />
      {loadError ? (
        <div className={panel}>
          <EmptyState title="We couldn't load your account" body={loadError}>
            <Button variant="outline" onClick={load}>
              Try again
            </Button>
          </EmptyState>
        </div>
      ) : !account ? (
        <div aria-busy="true" className="grid max-w-[720px] gap-4">
          <Skeleton className="h-[200px] rounded-2xl bg-white/[0.04]" />
          <Skeleton className="h-[260px] rounded-2xl bg-white/[0.04]" />
          <Skeleton className="h-[140px] rounded-2xl bg-white/[0.04]" />
        </div>
      ) : (
        <div className="grid max-w-[720px] gap-4">
          <ProfileSection account={account} onSaved={(username) => setAccount({ ...account, username })} />
          <PasswordSection account={account} onSaved={() => setAccount({ ...account, hasPassword: true })} />
          <DeleteSection account={account} />
        </div>
      )}
    </AppPage>
  );
}

function ProfileSection({ account, onSaved }: { account: AccountInfo; onSaved: (name: string) => void }) {
  const [name, setName] = useState(account.username);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const trimmed = name.trim();
  const changed = trimmed !== account.username;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX) return setError(`Use ${NAME_MIN} to ${NAME_MAX} characters.`);
    setError("");
    setSaving(true);
    try {
      const saved = await updateName(trimmed);
      setStoredName(saved);
      onSaved(saved);
      toast.success("Name updated.");
    } catch (err) {
      setError(errorText(err, "Couldn't save your name."));
    }
    setSaving(false);
  };

  return (
    <section className={panel}>
      <PanelTitle aside={<UserRound className="size-4" />}>Profile</PanelTitle>
      <form onSubmit={onSubmit} className="grid gap-4 p-5">
        <Field id="settings-name" label="Name" hint="Zara uses it to greet you in interviews." error={error}>
          <Input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} autoComplete="name" aria-invalid={!!error} aria-describedby="settings-name-note" className={inputCls} />
        </Field>
        <Field id="settings-email" label="Email" hint="Used to sign in. It can't be changed yet.">
          <Input id="settings-email" value={account.email} readOnly aria-describedby="settings-email-note" className={cn(inputCls, "text-white/55")} />
        </Field>
        <div>
          <Button type="submit" size="sm" disabled={!changed || saving} className="h-9">
            {saving ? <Loader2 className="animate-spin" /> : null} Save name
          </Button>
        </div>
      </form>
    </section>
  );
}

function PasswordSection({ account, onSaved }: { account: AccountInfo; onSaved: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const found: typeof errors = {};
    if (account.hasPassword && !current) found.current = "Enter your current password.";
    if (next.length < PASSWORD_MIN) found.next = `Use at least ${PASSWORD_MIN} characters.`;
    else if (account.hasPassword && next === current) found.next = "Choose a password different from your current one.";
    if (confirm !== next) found.confirm = "The passwords don't match.";
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await changePassword(next, account.hasPassword ? current : undefined);
      setCurrent("");
      setNext("");
      setConfirm("");
      onSaved();
      toast.success(account.hasPassword ? "Password changed." : "Password set. You can now sign in with your email.");
    } catch (err) {
      const message = errorText(err, "Couldn't update your password.");
      setErrors(/current/i.test(message) ? { current: message } : { next: message });
    }
    setSaving(false);
  };

  return (
    <section className={panel}>
      <PanelTitle aside={<KeyRound className="size-4" />}>{account.hasPassword ? "Change password" : "Set a password"}</PanelTitle>
      <form onSubmit={onSubmit} noValidate className="grid gap-4 p-5">
        {!account.hasPassword ? (
          <p className="m-0 text-[13px] leading-[1.5] text-white/55">You signed up with Google. Set a password to also sign in with your email.</p>
        ) : null}
        {account.hasPassword ? (
          <Field id="settings-current" label="Current password" error={errors.current}>
            <Input id="settings-current" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" aria-invalid={!!errors.current} aria-describedby="settings-current-note" className={inputCls} />
          </Field>
        ) : null}
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <Field id="settings-new" label="New password" hint={`At least ${PASSWORD_MIN} characters.`} error={errors.next}>
            <Input id="settings-new" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" aria-invalid={!!errors.next} aria-describedby="settings-new-note" className={inputCls} />
          </Field>
          <Field id="settings-confirm" label="Confirm new password" error={errors.confirm}>
            <Input id="settings-confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" aria-invalid={!!errors.confirm} aria-describedby="settings-confirm-note" className={inputCls} />
          </Field>
        </div>
        <div>
          <Button type="submit" size="sm" disabled={saving} className="h-9">
            {saving ? <Loader2 className="animate-spin" /> : null} {account.hasPassword ? "Change password" : "Set password"}
          </Button>
        </div>
      </form>
    </section>
  );
}

function DeleteSection({ account }: { account: AccountInfo }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const ready = typed === "DELETE" && (!account.hasPassword || password.length > 0);

  const onOpenChange = (o: boolean) => {
    if (deleting) return;
    setOpen(o);
    if (!o) {
      setPassword("");
      setTyped("");
      setError("");
    }
  };

  const onDelete = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setError("");
    setDeleting(true);
    try {
      await deleteAccount(account.hasPassword ? password : undefined);
      clearStoredSession();
      router.replace("/");
    } catch (err) {
      setError(errorText(err, "Couldn't delete your account. Please try again."));
      setDeleting(false);
    }
  };

  return (
    <section className={cn(panel, "border-[#f87171]/20")}>
      <PanelTitle aside={<Trash2 className="size-4 text-[#fca5a5]" />}>Delete account</PanelTitle>
      <div className="flex flex-wrap items-center justify-between gap-4 p-5">
        <p className="m-0 max-w-[460px] text-[13px] leading-[1.55] text-white/55">
          Permanently deletes your account and everything in it: interviews and reports, your resume, tracked applications and coding submissions. This can&rsquo;t be undone.
        </p>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="h-9 border-[#f87171]/30 bg-[#f87171]/[0.06] text-[#fca5a5] hover:bg-[#f87171]/[0.12] hover:text-[#fecaca]">
          <Trash2 /> Delete account
        </Button>
      </div>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="border-white/10 sm:max-w-[440px]">
          <form onSubmit={onDelete} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Delete your account?</DialogTitle>
              <DialogDescription>All your interviews, reports, resume, applications and coding history are deleted right away. This can&rsquo;t be undone.</DialogDescription>
            </DialogHeader>
            {account.hasPassword ? (
              <Field id="delete-password" label="Your password">
                <Input id="delete-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={inputCls} />
              </Field>
            ) : null}
            <Field id="delete-confirm" label="Type DELETE to confirm">
              <Input id="delete-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} className={inputCls} />
            </Field>
            {error ? (
              <p role="alert" className="m-0 rounded-lg border border-[#f87171]/25 bg-[#f87171]/[0.07] px-3 py-2 text-[12.5px] text-[#fecaca]">
                {error}
              </p>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={deleting}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={!ready || deleting}>
                {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />} Delete forever
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
