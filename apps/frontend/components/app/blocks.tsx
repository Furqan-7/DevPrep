"use client";

/** Blocks built from the components in ../ui. Use these before writing new markup. */

import { AlertCircle, Check, Copy, LoaderCircle } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export type Tone = "neutral" | "ok" | "warn" | "bad" | "info" | "violet";

// ------------------------------------------------------------------ small things
/** Status with a dot, like "• Scored". */
export function StatusPill({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  const dot = { neutral: "bg-muted-foreground", ok: "bg-success", warn: "bg-warning", bad: "bg-destructive", info: "bg-info", violet: "bg-violet" }[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-secondary-foreground", className)}>
      <span className={cn("size-1.5 rounded-full", dot)} />
      {children}
    </span>
  );
}

/** One number with its name above and a line under it. */
export function Stat({ label, value, hint, icon }: { label: ReactNode; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2 text-muted-foreground [&_svg]:size-3.5">
        <p className="m-0 text-xs">{label}</p>
        {icon}
      </div>
      <p className="m-0 mt-3 text-[28px] font-medium leading-none tracking-[-0.04em] tabular text-foreground">{value}</p>
      {hint && <div className="mt-2 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

/** Copies `text` and says so. */
export function CopyButton({ text, label = "Copy", copied = "Copied" }: { text: string; label?: string; copied?: string }) {
  return (
    <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(text).then(() => toast.success(copied), () => toast.error("Your browser didn't allow copying. Select the text instead."))}>
      <Copy /> {label}
    </Button>
  );
}

// ------------------------------------------------------------------ form fields
function Field({ id, label, hint, error, children }: { id: string; label?: ReactNode; hint?: ReactNode; error?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1.5">
      {label && <Label htmlFor={id}>{label}</Label>}
      {children}
      {(error || hint) && (
        <p id={`${id}-note`} className={cn("m-0 text-[11px]", error ? "text-destructive" : "text-subtle-foreground")}>
          {error || hint}
        </p>
      )}
    </div>
  );
}
type FieldText = { label?: ReactNode; hint?: ReactNode; error?: ReactNode };

export function TextField({ label, hint, error, ...rest }: ComponentProps<"input"> & FieldText) {
  const auto = useId();
  const id = rest.id ?? auto;
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <Input {...rest} id={id} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} />
    </Field>
  );
}

export function TextareaField({ label, hint, error, ...rest }: ComponentProps<"textarea"> & FieldText) {
  const auto = useId();
  const id = rest.id ?? auto;
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <Textarea {...rest} id={id} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} />
    </Field>
  );
}

export function SelectField({ label, hint, error, value, onChange, options, placeholder, disabled }: FieldText & { value: string; onChange: (v: string) => void; options: { value: string; label: ReactNode }[]; placeholder?: string; disabled?: boolean }) {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} className="w-full" aria-invalid={error ? true : undefined}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export function CheckField({ label, checked, onChange, disabled }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} disabled={disabled} />
      <Label htmlFor={id} className="text-[13px] font-normal text-secondary-foreground">
        {label}
      </Label>
    </div>
  );
}

/** A setting that takes effect at once: the name on the left, the switch on the right. */
export function SwitchField({ label, description, checked, onChange, disabled }: { label: ReactNode; description?: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <Label htmlFor={id} className="text-[13px] font-medium text-foreground">
          {label}
        </Label>
        {description && <p className="m-0 mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}

/** Pick any number of a few short options. */
export function Chips<T extends string>({ options, value, onChange, labels }: { options: readonly T[]; value: T[]; onChange: (v: T[]) => void; labels?: Partial<Record<T, string>> }) {
  return (
    <ToggleGroup type="multiple" value={value} onValueChange={(v) => onChange(v as T[])}>
      {options.map((o) => (
        <ToggleGroupItem key={o} value={o}>
          {labels?.[o] ?? o}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/** Words the person types: Enter or a comma adds one, Backspace takes the last one out. */
export function TagInput({ value, onChange, placeholder, "aria-label": ariaLabel }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; "aria-label"?: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const parts = draft
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length) onChange([...new Set([...value, ...parts])]);
    setDraft("");
  };
  return (
    <div className="flex min-h-8 flex-wrap items-center gap-1.5 rounded-[7px] border border-input bg-card p-1 transition-[border-color,box-shadow] focus-within:border-[#5b5b5f] focus-within:ring-[3px] focus-within:ring-white/[0.06]">
      {value.map((v) => (
        <span key={v} className="inline-flex items-center gap-1 rounded bg-accent px-1.5 py-0.5 text-xs text-secondary-foreground">
          {v}
          <button type="button" aria-label={`Remove ${v}`} className="cursor-pointer text-subtle-foreground hover:text-destructive" onClick={() => onChange(value.filter((x) => x !== v))}>
            ×
          </button>
        </span>
      ))}
      <input
        value={draft}
        aria-label={ariaLabel}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={add}
        placeholder={placeholder}
        className="min-w-[8rem] flex-1 bg-transparent px-1.5 text-[13px] text-foreground outline-none placeholder:text-subtle-foreground"
      />
    </div>
  );
}

/** One of a few big choices. Put them in a role="radiogroup". */
export function ChoiceCard({ active, disabled, onClick, icon, title, body }: { active: boolean; disabled?: boolean; onClick: () => void; icon: ReactNode; title: string; body: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "relative flex cursor-pointer flex-col gap-2 rounded-lg border p-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        active ? "border-foreground/50 bg-accent/60" : "hover:border-border-strong hover:bg-accent/30",
      )}
    >
      <span className="flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-md border bg-muted text-muted-foreground [&_svg]:size-3.5">{icon}</span>
        <span className="text-[13px] font-medium text-foreground">{title}</span>
        <span className={cn("ml-auto flex size-4 items-center justify-center rounded-full border", active ? "border-foreground bg-foreground text-background" : "border-border-strong")}>{active && <Check className="size-2.5" strokeWidth={3} />}</span>
      </span>
      <span className="text-xs leading-relaxed text-muted-foreground">{body}</span>
    </button>
  );
}

// ------------------------------------------------------------------ states
export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle aria-hidden className={cn("size-4 animate-spin text-muted-foreground", className)} />;
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="space-y-3 p-5" aria-busy="true">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[13px] text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

/** Something worth knowing, with an optional way to act on it. */
export function Note({ tone = "neutral", icon, title, action, children }: { tone?: "neutral" | "ok" | "warn" | "bad"; icon?: ReactNode; title?: ReactNode; action?: ReactNode; children?: ReactNode }) {
  const look = {
    neutral: "bg-muted/40 [&>svg]:text-muted-foreground",
    ok: "border-success/30 bg-success/10 [&>svg]:text-success",
    warn: "border-warning/30 bg-warning/10 [&>svg]:text-warning",
    bad: "border-destructive/30 bg-destructive/10 [&>svg]:text-destructive",
  }[tone];
  return (
    <div className={cn("flex flex-wrap items-start gap-x-3 gap-y-2 rounded-lg border px-3.5 py-3 text-[13px] [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0", look)}>
      {icon}
      <div className="min-w-0 flex-1 basis-56 leading-relaxed text-secondary-foreground">
        {title && <p className="m-0 font-medium text-foreground">{title}</p>}
        {children}
      </div>
      {action}
    </div>
  );
}

/** Asks before something that can't be taken back. */
export function ConfirmDialog({ open, title, children, confirm, danger, busy, onConfirm, onClose }: { open: boolean; title: string; children?: ReactNode; confirm: string; danger?: boolean; busy?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription asChild>
            <div className="leading-relaxed">{children}</div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={danger ? "destructive" : "default"} loading={busy} onClick={onConfirm}>
            {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ------------------------------------------------------------------ tabs
/** The underlined tabs of a page, with an optional count. The page renders the content. */
export function PageTabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number; icon?: ReactNode }[]; value: T; onChange: (t: T) => void }) {
  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as T)}>
      <TabsList variant="line">
        {tabs.map((t) => (
          <TabsTrigger key={t.id} value={t.id}>
            {t.icon}
            {t.label}
            {t.count !== undefined && <span className="rounded bg-muted px-1.5 text-[10px] tabular text-muted-foreground">{t.count}</span>}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
