# App redesign guide

This guide gives DevPrep the same look as Miso: the same fonts, buttons, sizes, corners, colours and components.

**It changes only the sign-in and sign-up pages and everything inside the app. The landing page stays exactly as it is.**

The first part explains the look and how to build each component. The second part ([Source files](#14-source-files)) holds the finished code of every component, so nothing has to be guessed.

## Contents

1. [How to use this file](#1-how-to-use-this-file)
2. [What may change and what must not](#2-what-may-change-and-what-must-not)
3. [The look in short](#3-the-look-in-short)
4. [Fonts and text sizes](#4-fonts-and-text-sizes)
5. [Colours](#5-colours)
6. [Corners, spacing, sizes, shadows, icons, motion](#6-corners-spacing-sizes-shadows-icons-motion)
7. [Buttons](#7-buttons)
8. [Components, one by one](#8-components-one-by-one)
9. [The frame of the app](#9-the-frame-of-the-app)
10. [Sign-in and sign-up pages](#10-sign-in-and-sign-up-pages)
11. [How to build a page](#11-how-to-build-a-page)
12. [Old classes and new ones](#12-old-classes-and-new-ones)
13. [Checks at the end](#13-checks-at-the-end)
14. [Source files](#14-source-files)

---

## 1. How to use this file

1. Make a folder named `design` at the top of the DevPrep project and put this file in it, as `design/README.md`. Don't replace the project's own `README.md`.
2. Commit everything, then make a new branch.
3. Open the project in Claude Code and send this:

> Read design/README.md and follow it. Redesign only the sign-in, sign-up, forgot-password and reset-password pages and everything inside the app (the dashboard). Don't touch the landing page. Start with the two commands in section 1, do what they leave to do by hand, then go through the checks in section 13.

These are the two commands. Run them from the top folder of the project. The first takes the installer out of this file, the second does the redesign:

```bash
node -e "const f=require('fs');f.writeFileSync('design/apply.mjs',f.readFileSync('design/README.md','utf8').replace(/\r/g,'').match(/\x60{3}js design\/apply\.mjs\n([\s\S]*?)\x60{3}\n/)[1])"
```

```bash
node design/apply.mjs
```

`apply.mjs` does five things, in this order:

| Step | What it does |
| --- | --- |
| 1. Files | Writes the components, the frame and the sign-in pages from section 14 into `apps/frontend`. A file that has changed since this guide was written is **not** overwritten. Its new version goes to `design/merge/` and is listed at the end. |
| 2. Styles | Adds the new colours and corners at the end of `app/globals.css`, only for elements inside `[data-app]`. |
| 3. Clean-up | Deletes `components/auth/AuthPanel.tsx`, which nothing uses any more. |
| 4. Classes | Moves the old colours, sizes and corners on the pages inside the app to the new ones (`restyle.mjs`). |
| 5. Last edits | Makes the changes that need a human eye: the interview room, big headings, hand-made buttons. |

At the end it checks that no file of the landing page changed and lists anything left to do by hand.

There is nothing to install: DevPrep already has every package the components need (`radix-ui`, `class-variance-authority`, `tailwind-merge`, `cmdk`, `lucide-react`, `motion`, `recharts`, `sonner`, `tw-animate-css`).

When the work is done, delete `design/merge`, `design/*.mjs`, `design/*.css` and `design/*.patch`. Keep this file as the guide for new pages.

---

## 2. What may change and what must not

All paths are inside `apps/frontend`.

**Redesign these**

| Part | Files |
| --- | --- |
| Sign in, sign up, forgot and reset password | `app/auth/*/page.tsx`, `components/auth/*` |
| The frame: menu, top bar, search | `components/dashboard/DashboardShell.tsx`, `AppSidebar.tsx` |
| Every page inside | `app/dashboard/**`, `components/{overview,interviews,report,coding,applications,resume,settings,admin}/*` |
| The shared report page | `app/r/[token]`, `components/report/SharedReportView.tsx` |
| Shared components | `components/ui/*`, `components/app/*` |

**Never touch these**

| Part | Files |
| --- | --- |
| The landing page | `app/page.tsx`, `components/landing/*` |
| Its styles | In `app/globals.css`: `:root`, `[data-theme="dark"]`, every `--dp-*` variable, every `.dp*` class, everything already in `@theme` |
| What both share | `app/layout.tsx`, `lib/fonts.ts`, `lib/utils.ts`, `components/brand/*`, `data/*`, `public/*` |
| Other public pages | `app/privacy/page.tsx`, `app/not-found.tsx` |

**Five rules**

1. Every new colour and corner hangs on `[data-app]`. Never put a new value in `:root`, and never set `--radius-*` or `--font-*` in `@theme`. That would change the landing page.
2. Change how things look, not what they do. API calls, checks, redirects, saved settings, keyboard shortcuts and texts for screen readers stay as they are.
3. Keep DevPrep's own logo, name and texts. Only the look comes from Miso.
4. Use a component from `components/ui` or `components/app` before writing new markup.
5. No raw colours in pages (`bg-[#141414]`, `text-white/60`). Use the names from section 5. The sign-in pages are the one exception: their class strings live in `components/auth/styles.ts`.

**Why the landing page is safe:** the new look works only inside an element with `data-app`. The app's frame, the four sign-in pages, the interview room and the shared report have it. The landing page doesn't. Menus, dialogs, tooltips and selects are drawn at the end of `<body>`, outside the frame, so each of them carries `data-theme="dark" data-app` itself.

---

## 3. The look in short

- **Dark and neutral.** Near-black surfaces, each step a little lighter than the one behind it. No brand colour: the accent is near-white.
- **One white button per page.** It's the main action. Everything else is dark or has no fill.
- **Colour means something.** Green is good, amber is careful, red is a problem, blue is information. Never decoration.
- **Thin lines instead of shadows.** Cards have a 1px border and no shadow. Only things that float have one.
- **Small, tight text.** 13px is the normal size, headings are medium weight with tight letter spacing.
- **No glows, no gradients** except on the buttons, which look like metal.

---

## 4. Fonts and text sizes

| Font | Where | Class |
| --- | --- | --- |
| **Inter** (variable, 100 to 900) | All text in the app and the sign-in pages | `font-sans` |
| System monospace | Code, and the tiny captions on the sign-in pages | `font-mono` |

DevPrep already loads Inter in `lib/fonts.ts`, so there is nothing to add. Don't use Outfit or the Instrument Serif italic inside the app. Those belong to the landing page.

| Text | Size / line | Weight | Letter spacing | Classes |
| --- | --- | --- | --- | --- |
| Heading of a sign-in page | 34 / 40 | 500 | -0.045em | `text-[34px] font-medium leading-[40px] tracking-[-0.045em]` |
| Title of one thing (a role, a report) | 28 / 34 | 500 | -0.04em | `text-[28px] font-medium leading-[34px] tracking-[-0.04em]` |
| Big number | 28 / 28 | 500 | -0.04em | `text-[28px] font-medium leading-none tracking-[-0.04em] tabular` |
| **Page title** | 22 / 28 | 500 | -0.04em | `text-[22px] font-medium leading-[28px] tracking-[-0.04em]` |
| Dialog title | 15 | 600 | normal | `text-[15px] font-semibold leading-none` |
| Card title | 13 | 500 | -0.01em | `text-[13px] font-medium tracking-[-0.01em]` |
| **Normal text** | 13 / 20 | 400 | -0.01em | `text-[13px] leading-5` |
| Label, second line | 12 | 400 or 500 | -0.01em | `text-xs` |
| Badge, hint, table heading | 11 | 500 | normal | `text-[11px]` |
| Key on a keyboard | 10 | 500 | normal | `text-[10px]` |

- 600 is only for buttons, dialog titles and initials. Never use 700.
- Capitals only for the small group names in the menu, dropdowns and tables: `text-[11px] font-medium uppercase tracking-wide text-subtle-foreground`.
- Numbers that change or stand in a column get `tabular`.
- `ui-type` on the outermost element sets the -0.01em for everything inside.
- A long text gets `leading-relaxed` and at most about 640px.

---

## 5. Colours

Set under `[data-app]` in `app/globals.css`. Use the class, never the value.

**Surfaces, from the back to the front**

| Name | Value | Class | For |
| --- | --- | --- | --- |
| Edge | `#090909` | `bg-[#090909]` | Only the rim around the app's frame |
| Background | `#0f0f0f` | `bg-background` | The page |
| Sidebar | `#121212` | `bg-sidebar` | The menu |
| Card | `#141414` | `bg-card` | Cards, fields |
| Popover | `#1a1a1a` | `bg-popover` | Menus, dialogs, tooltips |
| Muted | `#1a1a1a` | `bg-muted` | Icon tiles, empty tracks. `bg-muted/40` for a card inside a card |
| Accent | `#1d1d1d` | `bg-accent` | Hover, the current menu item, a chosen option |

**Lines**

| Name | Value | Class | For |
| --- | --- | --- | --- |
| Border | `#222222` | `border` | Cards, dividers. This is the default, so `border` alone is enough |
| Strong border | `#2b2b2b` | `border-border-strong` | Fields, menus, dialogs, a card on hover |
| Ring | `#8a8a8a` | `ring-ring/40` | Keyboard focus |

**Text**

| Name | Value | Class | For |
| --- | --- | --- | --- |
| Foreground | `#ededed` | `text-foreground` | Titles, values |
| Secondary | `#bcbcbc` | `text-secondary-foreground` | Longer text, menu items |
| Muted | `#8a8a8a` | `text-muted-foreground` | Descriptions, dates |
| Subtle | `#5f5f5f` | `text-subtle-foreground` | Placeholders and group names only. Too faint for anything people must read |

**Meaning**

| Name | Value | Class | For |
| --- | --- | --- | --- |
| Brand | `#e8e8e8` | `bg-brand` | Switch on, checkbox, progress. Text on it: `text-brand-foreground` |
| Success | `#3ecf8e` | `text-success` | Done, a score of 80 or more |
| Info | `#4c8dff` | `text-info` | For your information, 60 to 79 |
| Warning | `#f5a524` | `text-warning` | Careful, 40 to 59 |
| Destructive | `#f2555a` | `text-destructive` | Errors, deleting, under 40 |
| Violet | `#a48bff` | `text-violet` | A rare sixth kind |

A coloured box always has the same recipe: border 25 to 30%, fill 10 to 12%, full colour for the text. For example `border-success/25 bg-success/12 text-success`.

**Charts:** `--chart-1` `#3987e5`, `--chart-2` `#d95926`, `--chart-3` `#199e70`, `--chart-4` `#c98500`, `--chart-5` `#8a8a8a`, grid lines `--chart-grid` `#1f1f23`. Use them in this order. One line of data uses `var(--chart-1)`; on the overview it is `var(--secondary-foreground)`, without a fill below it. Text in a chart uses `var(--muted-foreground)`. For a see-through version write `color-mix(in oklab, var(--chart-1) 20%, transparent)`.

---

## 6. Corners, spacing, sizes, shadows, icons, motion

**Corners**

| Size | Class | For |
| --- | --- | --- |
| 4px | `rounded-[4px]` | Checkbox, keyboard key |
| 6px | `rounded-sm` | Tiny things |
| **7px** | `rounded-[7px]` | **Buttons, fields, selects** |
| 8px | `rounded-md` | Badges, menu items, small icon tiles |
| 10px | `rounded-lg` | Menus, notes, cards inside a card, rows of the side menu |
| **14px** | `rounded-xl` | **Cards, dialogs** |
| 18px | `rounded-2xl` | The app's frame |
| Round | `rounded-full` | Avatars, status pills, chips, switches |

The rule: the inner corner is always smaller than the outer one. A card is `xl`, a box in it is `lg`, a badge in that is `md`.

**Heights**

| Height | For |
| --- | --- |
| 28px | Small button, small select |
| **32px** | **Button, field, select, menu row, search box** |
| 40px | Large button, fields and main button on the sign-in pages |
| 46px | Header row of a card |
| 48px | Top bar |

**Spacing** (steps of 4px)

| Where | Value |
| --- | --- |
| Around a page | `px-4 py-6`, from 768px `px-8 py-8` |
| Widest page | 1152px (`max-w-6xl`) |
| Under the page's heading | `mb-6` |
| Between cards | `gap-3` or `gap-4` |
| Inside a card | `p-4`, big ones `p-5` |
| Inside a dialog | `p-5`, with `gap-4` between its parts |
| Between fields | `gap-4`. Label to field: `gap-1.5` |
| Between buttons | `gap-2` |

**Shadows:** none on cards. Menus `shadow-xl shadow-black/40`, dialogs `shadow-2xl shadow-black/50`, tooltips `shadow-lg`. Buttons have their own.

**Icons:** `lucide-react`, 16px in buttons (added by itself), 14px in small places (`size-3.5`), 18px in the narrow menu. Always `text-muted-foreground` unless the icon has a meaning. An icon in front of a page title sits in a 36px tile: `grid size-9 place-items-center rounded-lg border bg-muted text-muted-foreground`.

**Motion:** the curve is always `[0.22, 1, 0.36, 1]` (`ease` in `components/app/kit.tsx`). Cards come in over 0.4s, rising 8px, each 0.04 to 0.06s after the one before. Bars and rings fill over 0.9s. Hover changes only colours. For people who switched on reduced motion, cards only fade in (`MotionConfig` in the frame does this).

---

## 7. Buttons

```tsx
import { Button, buttonVariants } from "@/components/ui/button";
```

**Kinds**

| `variant` | Looks like | When |
| --- | --- | --- |
| `default` | White metal, dark text | The one main action of a page or dialog |
| `outline` | Dark, thin light line on top | Every other action |
| `ghost` | No fill until hover | Quiet actions, Cancel, icons in a bar |
| `brand` | Grey metal | An action that should stand out next to the white one. Rare |
| `destructive` | Red metal | Deleting, in the dialog that asks first |
| `link` | Underlined text | An action inside a sentence |
| `secondary` | Same as `outline` | Only there so that older code keeps working |

**Sizes**

| `size` | Height | Text | Side padding | When |
| --- | --- | --- | --- | --- |
| `default` | 32px | 12px | 12px (10 with an icon) | Nearly always |
| `sm` | 28px | 11.5px | 10px (8 with an icon) | In card headers, rows and tables |
| `lg` | 40px | 13px | 20px (16 with an icon) | The start of something big, like an interview |
| `icon` | 32 × 32px | | | Only an icon |
| `icon-sm` | 28 × 28px | | | Only an icon, in a bar or row |

All of them: 7px corners, weight 600, letter spacing -0.01em, 8px between icon and text, 16px icons, a 3px grey ring on keyboard focus, 50% see-through when disabled.

**The values, if you build one without the component**

| | Fill | Border | Text | Shadow | Hover |
| --- | --- | --- | --- | --- | --- |
| White | `linear-gradient(180deg, #fff 0%, #f1f1f1 40%, #d2d2d2 100%)` | `rgba(255,255,255,.7)` | `#161616` | `0 2px 10px rgba(0,0,0,.55), inset 0 -1px 0 rgba(0,0,0,.12)` | 5% brighter |
| Dark | `#1d1d1d` | `#2b2b2b` | `#ededed` | `inset 0 1px 0 rgba(255,255,255,.06)` | `#252525` |
| Grey | `linear-gradient(180deg, #78787c 0%, #5a5a5e 45%, #434346 100%)` | `#5b5b5f` | `#fff` | `inset 0 1px 0 rgba(255,255,255,.22), 0 1px 2px rgba(0,0,0,.6)` | 10% brighter |
| Red | `linear-gradient(180deg, #e0565b 0%, #c4383d 100%)` | `#7a2a2d` | `#fff` | `inset 0 1px 0 rgba(255,255,255,.2), 0 1px 2px rgba(0,0,0,.6)` | 10% brighter |

**Examples**

```tsx
// The main action, with an icon
<Button onClick={save}>
  <Plus /> Add application
</Button>

// Everything else
<Button variant="outline">Share</Button>

// While it's working: shows a spinner and can't be pressed twice
<Button loading={saving} onClick={save}>
  {saving ? "Saving…" : "Save"}
</Button>

// A link that looks like a button
<Button asChild variant="outline" size="sm">
  <Link href="/dashboard/reports">Open report</Link>
</Button>

// Only an icon: always give it a name
<Button variant="ghost" size="icon-sm" aria-label="Refresh" onClick={refresh}>
  <RefreshCw />
</Button>
```

**Rules**

- One white button per page or dialog. If two seem equally important, one of them isn't.
- Don't change a button's height, corners, colours or text size with `className`. Only its place: `w-full`, `mt-4`, `ml-auto`.
- Say what happens: "Add application", not "Submit". Sentence case, no full stop.
- In a dialog the main button is on the right, Cancel to its left as `ghost`.
- For an element that can't be a `Button`, use the same look with `className={buttonVariants({ variant: "outline" })}`.

---

## 8. Components, one by one

The full code of each is in section 14. This is what each one is for, its size and how to use it.

### Card

`components/app/kit.tsx`. The box nearly everything sits in: 14px corners, 1px border, `#141414`, no shadow. The header is 46px high with a 13px title, an optional ⓘ and something small on the right.

```tsx
<Card title="Score trend" hint="Your last reports, oldest first." aside={<Chip>Last 7 reports</Chip>} bodyClassName="p-4">
  Content
</Card>
```

For a card that doesn't come in with motion, use `<section className={panel}>` with `<PanelTitle>` from `components/app/AppPage.tsx`. A box inside a card is `rounded-lg border bg-muted/40 p-3.5`, never another full card.

### One number

`Stat` in `components/app/blocks.tsx`. Name on top (12px, muted), number (28px), a line below.

```tsx
<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
  <Stat label="Interviews" value={7} hint="+2 this week" icon={<FileText />} />
  <Stat label="Average score" value={74} hint="Out of 100" />
</div>
```

### Status pill, badge and chip

| Component | Shape | For |
| --- | --- | --- |
| `StatusPill` | Round, grey, coloured dot | The state of something: Active, Not scored yet |
| `Badge` | 8px corners, tinted | A category: Easy, Medium, Hard |
| `Chip` | 24px high, grey | A small note in a card header: Last 7 reports |

```tsx
<StatusPill tone="ok">Active</StatusPill>
<Badge variant="warning">Medium</Badge>
<Chip>24 roles</Chip>
```

`StatusPill` tones: `neutral`, `ok`, `warn`, `bad`, `info`, `violet`. `Badge` kinds: `secondary` (normal), `outline`, `success`, `warning`, `destructive`, `brand`, `violet`, `default`.

### Fields

32px high, 7px corners, `#141414`, border `#2b2b2b`, 13px text, 10px padding at the sides. On focus the border turns `#5b5b5f` with a soft 3px ring. The label is 12px and sits 6px above, the hint or the error is 11px below.

```tsx
<div className="grid gap-4 sm:grid-cols-2">
  <TextField label="Company" value={company} onChange={(e) => setCompany(e.target.value)} error={error} />
  <TextField label="Job link" type="url" placeholder="https://" hint="Optional" />
  <SelectField label="Stage" value={stage} onChange={setStage} options={[{ value: "saved", label: "Saved" }, { value: "applied", label: "Applied" }]} />
  <TextareaField label="Notes" placeholder="Referral, recruiter, interview dates…" />
</div>
```

These four connect the label, the hint and the error to the field for screen readers. Show the error in the field it belongs to, in place of the hint. Without a label, use `Input`, `Textarea` or `Select` from `components/ui`.

### Checkbox, switch and choices

| Component | For |
| --- | --- |
| `CheckField` | Yes or no in a form that is saved with a button |
| `SwitchField` | A setting that takes effect at once |
| `ChoiceCard` | One of two to four options that need explaining |
| `Chips` | Any number of short options |
| `TagInput` | Words the person types |
| `Slider` | A number where the exact value doesn't matter |

```tsx
<CheckField label="Ask about my resume" checked={on} onChange={setOn} />
<SwitchField label="Weekly summary" description="Every Monday by email." checked={on} onChange={setOn} />

<div role="radiogroup" aria-label="Level" className="grid gap-2 sm:grid-cols-2">
  <ChoiceCard active={level === "mid"} onClick={() => setLevel("mid")} icon={<Target />} title="Mid-level" body="Real-world trade-offs and things you've built." />
  <ChoiceCard active={level === "senior"} onClick={() => setLevel("senior")} icon={<Award />} title="Senior" body="Architecture, scale and leading decisions." />
</div>
```

Checkbox: 16px, 4px corners. Switch: 32 × 18px. Both turn near-white when on, not green or blue.

### Tabs

Two kinds. Don't mix them up.

```tsx
// Parts of a page: underlined, 40px high
<PageTabs tabs={[{ id: "summary", label: "Summary" }, { id: "interviews", label: "Interviews", count: 7 }]} value={tab} onChange={setTab} />

// A filter in a card header: small, in a box
<Tabs value={filter} onValueChange={setFilter}>
  <TabsList>
    <TabsTrigger value="all">All</TabsTrigger>
    <TabsTrigger value="scored">Scored</TabsTrigger>
  </TabsList>
</Tabs>
```

### Table

13px text, header row 36px with 11px headings, rows about 40px, a line between rows, `#1d1d1d` at 40% on hover. Numbers on the right with `tabular`. Put it straight into a card, without padding around it. On a phone it scrolls sideways inside the card, so the page never does.

```tsx
<section className={panel}>
  <PanelTitle aside="Last 30 days">Latest interviews</PanelTitle>
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Role</TableHead>
        <TableHead className="text-right">Score</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow>
        <TableCell className="font-medium">Backend Engineer</TableCell>
        <TableCell className="text-right tabular">74</TableCell>
      </TableRow>
    </TableBody>
  </Table>
</section>
```

### Dialog and side sheet

Dialog: 14px corners, `#1a1a1a`, 20px padding, title 15px, text 13px, black at 70% behind it with a light blur. On a phone it keeps 16px from the edges and scrolls inside.

```tsx
<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Add an application</DialogTitle>
      <DialogDescription>Track a job you found anywhere.</DialogDescription>
    </DialogHeader>
    <TextField label="Company" />
    <DialogFooter>
      <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      <Button>Add application</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

Before deleting anything, ask with `ConfirmDialog`:

```tsx
<ConfirmDialog open={open} danger title="Delete this report?" confirm="Delete report" busy={saving} onConfirm={remove} onClose={() => setOpen(false)}>
  The score and the answers go too. This can't be undone.
</ConfirmDialog>
```

`Sheet` slides in from a side: the menu on a phone, or details next to a list.

### Menu, select, popover, tooltip

All of them: `#1a1a1a`, border `#2b2b2b`, 10px corners (tooltip 8px), rows 13px with 8px corners and `#1d1d1d` under the pointer.

```tsx
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="ghost" size="icon-sm" aria-label="More">
      <Ellipsis />
    </Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuItem>
      <Pencil /> Rename
    </DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem variant="destructive">
      <Trash2 /> Delete
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>

<Tooltip>
  <TooltipTrigger asChild>
    <Button variant="ghost" size="icon-sm" aria-label="Settings"><Settings /></Button>
  </TooltipTrigger>
  <TooltipContent>Settings</TooltipContent>
</Tooltip>
```

Tooltips need a `TooltipProvider` around them. The app's frame has one. If you make a new component that opens on top of the page, give its content `data-theme="dark" data-app`, or it will have the landing page's colours.

### Search (⌘K)

`components/ui/command.tsx`, already used by `CommandMenu`. Rows 13px with a 16px icon, group names 11px. The field on top has no border.

### Progress, ring and streak

```tsx
<Progress value={38} indicatorClassName="bg-warning" />

<Ring value={74} size={48} stroke={4} color={scoreColor(74)}>74</Ring>
```

Bars are 6px high and round, on `bg-muted`. A ring is 36px in rows, 48px in cards. The colour of a score always comes from `scoreColor()`, so the same score has the same colour everywhere.

### Empty, loading, error

Every list and card needs all three.

```tsx
<EmptyState icon={FileText} title="No reports yet" body="Finish an interview and its report appears here.">
  <Button size="sm">Start an interview</Button>
</EmptyState>

<Loading />

<ErrorNote>We couldn&rsquo;t load your reports. Try again in a moment.</ErrorNote>
```

- **Empty:** say what will be here and how to get it, with one button.
- **Loading:** `Skeleton` boxes in the shape of what comes, not a spinner in the middle of the page. A spinner only inside a button.
- **Error:** say what went wrong and what to do.

### Note and toast

`Note` stays on the page, a toast goes away.

```tsx
<Note tone="warn" title="Your microphone is blocked" action={<Button size="sm" variant="outline">Try again</Button>}>
  Allow it in your browser&rsquo;s address bar.
</Note>
```

```ts
toast.success("Report shared");
```

A toast is for something that worked. An error that needs reading belongs in an `ErrorNote`.

### The small ones

| Component | Size | For |
| --- | --- | --- |
| `Avatar` | 32px, round | Initials at 11px, weight 600 |
| `Kbd` | 20px high | A keyboard key |
| `Separator` | 1px | Between groups in one card |
| `Accordion` | 15px questions | Questions and answers |
| `Collapsible` | | One part to open and close |
| `ScrollArea` | 8px bar | A long list with a fixed height |
| `CopyButton` | `sm` | Copies a text and says so |
| `InfoTip` | 14px icon | One sentence of explanation next to a title |

---

## 9. The frame of the app

`components/dashboard/DashboardShell.tsx` and `AppSidebar.tsx`.

```
#090909, 6px around the frame from 768px up
┌──────────────────┬────────────────────────────────────────────┐
│ 240              │ Top bar, 48px: menu button, page name,     │
│ ▣ DevPrep        │ search (at most 380px), Start interview     │
│ PRACTICE         ├────────────────────────────────────────────┤
│  Overview        │                                            │
│  Interviews      │  The page, at most 1152px wide             │
│ CAREER           │  (the overview 1240px).                    │
│ RECENT ROLES     │  Only this part scrolls.                   │
│                  │                                            │
│  How it works    │                                            │
│  Settings        │                                            │
│ (F) Furqan    …  │                                            │
└──────────────────┴────────────────────────────────────────────┘
```

| Part | How it's built |
| --- | --- |
| Frame | `h-dvh overflow-hidden bg-[#090909] md:p-1.5`, inside it `bg-sidebar md:rounded-2xl md:border` |
| Menu | One menu, 240px. Rows are 32px high with 10px corners and a 16px icon. The current one has `bg-accent text-foreground`. Help, settings and the account (name, streak, a menu with the profile and signing out) are at the bottom |
| Narrow menu | The same menu with only its icons: 52px, buttons 36 × 36px with 18px icons and a tooltip. It takes the place of the wide one, they never stand side by side |
| Group names | 11px capitals, `text-subtle-foreground` |
| Top bar | 48px with a line below. Search in the middle opens ⌘K |
| Main button | White on the overview only, because every other page has its own white button. Hidden where it would lead to the page you're on, and on the overview before the first report, where the page has its own |

| Width | What changes |
| --- | --- |
| 1024px and up | The wide menu. The button in the top bar makes it narrow. The choice is remembered |
| 768 to 1023px | The narrow menu. The wide one opens as a sheet from the left |
| Under 768px | No menu at the side, no rim, no round corners. The menu opens as a sheet, 264px wide |

- The page scrolls inside its own box, not the window. A `sticky` part therefore starts at `top-0`, not under the top bar.
- The live interview (`/session`) has no frame. Its own outermost element carries `data-theme="dark" data-app`.

---

## 10. Sign-in and sign-up pages

Two halves from 1024px up. Below that, only the form.

| Part | How it's built |
| --- | --- |
| Left half | `#0f0f0f`. A 62px bar with the logo and one dark button to the other page. The form is 380px wide, in the middle |
| Heading | 34/40, two lines: the first white, the second `#a9a9a9`. "Welcome back." / "Ready when you are." |
| Line below | 14.5px, `#bcbcbc`, 18px under the heading |
| Fields | 40px high, 14px text. The label is 12px, 8px above. "Forgot it?" on the right of the label. An eye shows the password |
| Main button | White, 40px, full width, 12px text, an arrow after the text |
| Google button | Dark, 40px, after a line with "or". Can't be pressed yet, says "Coming soon" |
| Error | A box above the form for the whole form, 12px red text under a single field |
| Last line | "New to DevPrep? Create an account", 13px, the link underlined |
| Right half | A small feed of examples over a sunrise made of dots, drawn on a canvas (`Sunrise.tsx`). Decoration, so screen readers skip it. It stands still with reduced motion |

```tsx
<AuthShell title="Welcome back." sub="Ready when you are." lead="Zara and all 24 interview roles are waiting." other={{ label: "Sign up", href: "/auth/signup" }}>
  <form className="grid gap-4">
    <AuthField id="email" label="Email" type="email" value={email} onChange={setEmail} />
    <PasswordField id="password" label="Password" value={password} onChange={setPassword} />
    <SubmitButton loading={saving} label="Sign in" loadingLabel="Signing in…" />
  </form>
</AuthShell>
```

Keep everything the pages already do: the checks, the messages for wrong passwords and too many attempts, `?next=`, and the email carried over to "forgot password".

---

## 11. How to build a page

```tsx
export function ReportsPage() {
  return (
    <AppPage
      icon={FileText}
      title="Reports"
      description="Every interview you've done and its score."
      actions={
        <Button>
          <Mic /> New interview
        </Button>
      }
    >
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Interviews" value={5} />
          <Stat label="Average" value={71} />
        </div>
        <section className={panel}>
          <PanelTitle>All interviews</PanelTitle>
          <EmptyState title="Nothing here yet" body="Your first interview will show up here." />
        </section>
      </div>
    </AppPage>
  );
}
```

1. `AppPage` gives the width, the padding, the title and the place for the buttons.
2. At most four numbers in a row on top.
3. Then the main thing, as wide as it needs. Side information goes on the right, 320 to 380px wide, from 1024 or 1280px up. Below that it goes underneath.
4. One white button, top right.
5. Check 390, 768, 1024 and 1440px. Nothing may scroll sideways except a table or a board inside its own box.

**Accessibility:** one `h1` per page. Every button with only an icon has an `aria-label`. Everything works with the keyboard and shows where the focus is. Colour is never the only sign: a dot has a word next to it.

---

## 12. Old classes and new ones

`restyle.mjs` does this for the pages that exist. Use the table for anything new.

| Old | New |
| --- | --- |
| `text-white`, `text-[#f0f0f0]` | `text-foreground` |
| `text-white/65` to `/88` | `text-secondary-foreground` |
| `text-white/38` to `/64` | `text-muted-foreground` |
| `text-white/37` and fainter | `text-subtle-foreground` |
| `border-white/[0.06]` | `border-border` |
| `border-white/10` and stronger | `border-border-strong` |
| `bg-white/[0.02]` | `bg-muted/40` |
| `bg-white/[0.04]` | `bg-muted` |
| `bg-white/[0.08]`, `hover:bg-white/[0.06]` | `bg-accent`, `hover:bg-accent` |
| `bg-[#0a0a0a]`, `bg-[#050506]` | `bg-background` |
| `bg-[#0f0f11]`, `bg-[#111113]` | `bg-card` |
| Blue `#4d7cff` as a fill | `bg-brand`, or `bg-accent` when it's faint |
| Blue text `#8fb0ff` | `text-info` |
| Green, amber, red values | `success`, `warning`, `destructive` |
| `shadow-[…]`, glows, `blur-3xl` | Nothing |
| `rounded-2xl` on a card | `rounded-xl` |
| `rounded-xl` inside a card | `rounded-lg` |
| `font-semibold`, `font-bold` in text | `font-medium` |
| 12.5, 13.5, 14px | 12, 13, 13px |
| 24 and 26px, 32 to 36px | 22px, 28px |
| Serif italic word in a heading | A second line in `text-[#a9a9a9]` |
| Round capital buttons in monospace | `<Button size="lg">` |

---

## 13. Checks at the end

**1. The code**

```bash
cd apps/frontend && npx next typegen && npx tsc --noEmit && npx eslint --max-warnings 0
```

**2. The landing page didn't change.** This must print nothing:

```bash
git status --porcelain | grep -E "app/page.tsx|app/layout.tsx|components/landing|components/brand|lib/|data/|public/"
```

Then take pictures of the landing page before and after, in light and in dark, at 1280 and at 390px, and compare them. Only the moving stars in the hero may differ. In `app/globals.css`, the only changes may be the old `[data-app]` rules taken out and the new block at the end.

**3. Every page, at 390, 768, 1024 and 1440px**

- [ ] Sign in, sign up, forgot password, reset password
- [ ] Overview, interviews, one role, how it works
- [ ] The interview: microphone check, live room, finished
- [ ] Reports, one report, the shared report
- [ ] Coding, one problem
- [ ] Applications, resume, settings, admin

**4. On each of them**

- [ ] No blue buttons, no glow, no white page
- [ ] One white button
- [ ] Nothing scrolls sideways
- [ ] Empty, loading and error look right
- [ ] Menu, dialog, select, tooltip and toast are dark, with the new corners
- [ ] The Tab key reaches everything and shows where it is

**5. Everything still works:** signing in and out, `?next=`, a wrong password, ⌘K, hiding the menu, moving an application, sharing a report, a whole interview.

---

## 14. Source files

The finished code. `apply.mjs` reads it from here, so don't change the first line of a block. The number after `was:` is the version of the file it replaces, so that newer work is never overwritten. Paths are inside `apps/frontend`, except those that start with `design/`.

### Tools

`apply.mjs` does the whole job. `restyle.mjs` is its fourth step: it moves the old classes to the new ones.

```js design/apply.mjs
/**
 * Applies the new look in one go: writes the files of README.md, adds the styles, moves the old
 * classes to the new ones and makes the last edits.
 *   node design/apply.mjs          from the top folder of the project, on a clean git tree
 * A file that changed since this guide was written is never overwritten: its new version goes to
 * design/merge/ and is listed at the end, to be merged by hand.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const design = dirname(fileURLToPath(import.meta.url));
const root = dirname(design);
const app = join(root, "apps/frontend");
const git = (args, input) => spawnSync("git", args, { cwd: root, input, encoding: "utf8" });
const text = (file) => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
/** The same number git gives a file. */
const id = (s) => createHash("sha1").update(`blob ${Buffer.byteLength(s)}\0${s}`).digest("hex").slice(0, 10);
const write = (file, s) => (mkdirSync(dirname(file), { recursive: true }), writeFileSync(file, s));

if (!existsSync(join(app, "app/globals.css"))) stop("There is no apps/frontend/app/globals.css here. Keep this file in the design folder at the top of the project.");
if (git(["status", "--porcelain", "--", "apps/frontend"]).stdout.trim()) stop("apps/frontend has changes that aren't committed. Commit them first, so that this can be undone.");

const byHand = [];
const readme = text(join(design, "README.md"));
const blocks = [...readme.matchAll(/^```\w+ (\S+)(?: was:(\w+))?\n([\s\S]*?)^```$/gm)].map(([, path, was, body]) => ({ path, was, body }));

// 1. The files
let written = 0;
for (const { path, was, body } of blocks) {
  if (path.startsWith("design/")) {
    if (path !== "design/apply.mjs") write(join(root, path), body);
    continue;
  }
  const file = join(app, path);
  const now = existsSync(file) ? text(file) : null;
  if (now === body) continue;
  if (now !== null && id(now) !== was) {
    write(join(design, "merge", path), body);
    byHand.push(`${path}: it changed since. Merge design/merge/${path} into it and keep the project's own logic.`);
    continue;
  }
  write(file, body);
  written++;
}
console.log(`${written} files written.`);

// 2. The styles: the old ones of the app out, the new ones at the end
const css = join(app, "app/globals.css");
const look = text(join(design, "app-look.css"));
let styles = text(css);
if (!styles.includes("App look (from Miso)")) {
  const from = styles.indexOf("/* ===== Signed-in app (DashboardShell sets data-app)");
  const to = styles.indexOf("/* diagonal stripes used as the empty track of bars */");
  if (from >= 0 && to > from) styles = styles.slice(0, from) + styles.slice(to);
  else byHand.push("app/globals.css: take out the old rules that start with [data-app], above the new ones at the end.");
  writeFileSync(css, `${styles.trimEnd()}\n\n${look}`);
  console.log("app/globals.css: styles added at the end.");
}

// 3. The old left half of the sign-in pages, which nothing uses any more
const panel = join(app, "components/auth/AuthPanel.tsx");
if (existsSync(panel) && !byHand.some((l) => /^(?:app|components)\/auth\//.test(l))) rmSync(panel);

// 4. Old classes to new ones
process.stdout.write(spawnSync("node", [join(design, "restyle.mjs")], { cwd: app, encoding: "utf8" }).stdout);

// 5. The last edits, file by file
let edited = 0;
for (const part of text(join(design, "last-edits.patch")).split(/^(?=diff --git )/m).filter((p) => p.startsWith("diff"))) {
  const file = part.match(/^diff --git a\/(\S+)/)[1];
  if (git(["apply", "--check", "--reverse", "--ignore-whitespace", "-"], part).status === 0) continue;
  if (git(["apply", "--ignore-whitespace", "-"], part).status === 0) edited++;
  else byHand.push(`${file}: make its edits from design/last-edits.patch by hand.`);
}
console.log(`${edited} files got their last edits.`);

// 6. The landing page must be as it was
const touched = git(["status", "--porcelain", "--", "apps/frontend/app/page.tsx", "apps/frontend/app/layout.tsx", "apps/frontend/components/landing", "apps/frontend/components/brand", "apps/frontend/lib", "apps/frontend/data", "apps/frontend/public"]).stdout.trim();
console.log(touched ? `STOP: files that must not change did change:\n${touched}` : "Landing page: not touched.");
console.log(byHand.length ? `\nLeft to do by hand:\n- ${byHand.join("\n- ")}` : "\nNothing left to do by hand. Go on with the checks in README.md.");

function stop(why) {
  console.error(why);
  process.exit(1);
}
```

```js design/restyle.mjs
/**
 * First pass of the new look: swaps the old fixed classes for the new ones in the signed-in app.
 *   node ../../design/restyle.mjs     (in apps/frontend, once; design/apply.mjs already does it)
 * It only opens the folders in APP. The landing page isn't among them, and must never be.
 * A file without old colours is skipped, so a second run does nothing.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const APP = ["app/dashboard", "app/r", "components/admin", "components/applications", "components/coding", "components/interviews", "components/overview", "components/report", "components/resume", "components/settings"];
/** The live room is drawn at a fixed size and zoomed, so only its colours change. */
const COLOURS_ONLY = /\/session\/|SpaceBackdrop/;

const OLD = /(?:text|bg|border|divide|ring|fill|outline|decoration)(?:-[tblrxy])?-(?:white|black)\b|#[0-9a-fA-F]{6}\b|rgba\(255/;
const hex = (list, name) => list.split(" ").map((h) => [h, name]);
const STATUS = Object.fromEntries([
  ...hex("#34d399 #6ee7b7 #22c55e", "success"),
  ...hex("#fbbf24 #fcd34d #f59e0b", "warning"),
  ...hex("#f87171 #fca5a5 #fecaca #ef4444", "destructive"),
  ...hex("#4d7cff #8fb0ff #a5b8ff #c7d5ff #3d6bf0", "info"),
]);
const SURFACE = Object.fromEntries([...hex("#050506 #08080a #0b0b0e #0a0a0a", "background"), ...hex("#0f0f11 #111113", "card"), ...hex("#141416 #141417 #151518", "muted"), ...hex("#1c1c1f #1f1f23", "accent")]);
const alpha = (a) => (a === undefined ? 1 : a.startsWith("[") ? Number(a.slice(1, -1)) : Number(a) / 100);

/** One class without its `hover:` part. Returns the new class, or null to take it out. `onBlue`: light text on a blue fill. */
function swap(cls, hover, onBlue) {
  let m;
  if ((m = cls.match(/^(text|fill|decoration)-(?:white|\[#(?:f0f0f0|ededed|ffffff|fff)\])(?:\/(.+))?$/))) {
    const a = alpha(m[2]);
    return `${m[1]}-${a > 0.88 ? "foreground" : a > 0.64 ? "secondary-foreground" : a > 0.37 ? "muted-foreground" : "subtle-foreground"}`;
  }
  if ((m = cls.match(/^(border(?:-[tblrxy])?|divide|ring)-white(?:\/(.+))?$/))) {
    const a = alpha(m[2]);
    return `${m[1]}-${a > 0.5 ? "foreground" : a >= 0.1 ? "border-strong" : "border"}`;
  }
  if ((m = cls.match(/^bg-(?:white|\[#(?:f0f0f0|fafafa|fcfbfc)\])(?:\/(.+))?$/))) {
    const a = alpha(m[1]);
    if (a > 0.4) return a > 0.95 ? "bg-primary" : "bg-primary/90";
    if (hover) return a < 0.04 ? "bg-accent/40" : "bg-accent";
    return a < 0.035 ? "bg-muted/40" : a < 0.055 ? "bg-muted" : a < 0.15 ? "bg-accent" : "bg-border-strong";
  }
  if (/^text-(?:black(\/.+)?|\[#0a0a0a\])$/.test(cls)) return "text-primary-foreground";
  if (/^bg-black\/.+$/.test(cls)) return "bg-background";
  if ((m = cls.match(/^(text|bg|border(?:-[tblrxy])?|ring|outline|decoration)-\[(#[0-9a-fA-F]{6})\](\/.+)?$/))) {
    const [, kind, h, a = ""] = m;
    const status = STATUS[h.toLowerCase()], surface = SURFACE[h.toLowerCase()];
    // Blue was the accent. Here the accent is near-white, and blue only means "for your information"
    if (status === "info" && kind !== "text") {
      const faint = a && alpha(a.slice(1)) < (kind === "bg" ? 0.25 : 0.35);
      if (kind === "bg") return faint || onBlue ? "bg-accent" : `bg-brand${a}`;
      return faint ? `${kind}-border-strong` : a ? `${kind}-foreground/50` : `${kind}-foreground`;
    }
    if (status) return `${kind}-${status}${a}`;
    if (surface) return `${kind}-${surface}${a}`;
  }
  // Glows, coloured shadows and the 1px highlight on cards go; an outline drawn as a shadow becomes a ring
  if ((m = cls.match(/^shadow-\[inset_0_0_0_1px_rgba\(255,255,255,(.+)\)\]$/))) return `ring-1 ring-inset ring-${Number(m[1]) >= 0.1 ? "border-strong" : "border"}`;
  if (/^shadow-\[/.test(cls)) return null;
  return cls;
}

const SIZE = { 9.5: "10", 10.5: "11", 11.5: "11", 12.5: "12", 13.5: "13", 14: "13", 14.5: "14", 15: "14", 15.5: "14", 16: "15", 17: "15", 24: "22", 26: "22", 32: "28", 34: "28", 36: "28" };
const RADIUS = { "rounded-2xl": "rounded-xl", "rounded-xl": "rounded-lg", "rounded-[16px]": "rounded-xl", "rounded-[14px]": "rounded-xl", "rounded-[12px]": "rounded-lg", "rounded-[9px]": "rounded-lg" };

/** A whole class string: colours, then sizes, corners, weight and tracking. */
function restyle(text, coloursOnly) {
  const size = Number(text.match(/(?:^|\s)text-\[([\d.]+)px\]/)?.[1] ?? 0);
  const onBlue = /bg-\[#4d7cff\](?!\/)/.test(text) && /text-(?:white|\[#f0f0f0\])(?![\w/])/.test(text);
  const next = text
    .split(/(\s+|["'])/)
    .map((token) => {
      if (!token.trim()) return token;
      const at = token.lastIndexOf(":") + 1; // hover:, sm:, data-[state=active]:
      const before = token.slice(0, at);
      let cls = swap(token.slice(at), /hover|active|open|focus/.test(before), onBlue);
      if (cls === null) return "";
      if (!coloursOnly) {
        cls = cls.replace(/^text-\[([\d.]+)px\]$/, (all, n) => (SIZE[n] ? `text-[${SIZE[n]}px]` : all));
        cls = RADIUS[cls] ?? cls;
        if (cls === "font-semibold" || cls === "font-bold") cls = "font-medium";
        if (/^tracking-\[-/.test(cls)) cls = size >= 17 ? "tracking-[-0.04em]" : "tracking-[-0.01em]";
        if (cls === "tabular-nums") cls = "tabular";
      }
      return cls.split(" ").map((c) => before + c).join(" ");
    })
    .join("")
    .replace(/ {2,}/g, " ");
  return /\s$/.test(text) ? next : next.trimEnd();
}

/** A shared Button or tab has one look, so classes that give it another one come out. Its place on the page stays. */
const LOOK = /^(?:[a-z-]+:|\[&[^\]]*\]:|data-\[[^\]]*\]:|after:!)*(?:h-(?!auto|full)|px-|py-|text-(?!center|left|right)|font-|rounded|border|bg-|tracking-|shadow|bottom-)/;
const plain = (source) => source.replace(/<(?:Button|TabsList|TabsTrigger|Skeleton|SelectTrigger|Input|Textarea|DialogContent|DropdownMenuContent|PopoverContent|SelectContent|TooltipContent)\b(?:[^>"{]|"[^"]*"|\{(?:[^{}]|\{[^{}]*\})*\})*>/g, (tag) =>
  tag.replace(/ className="([^"]*)"/, (_, list) => {
    const skeleton = tag.startsWith("<Skeleton"), keep = list.split(/\s+/).filter((c) => c && !(skeleton ? /^bg-/ : LOOK).test(c));
    return keep.length ? ` className="${keep.join(" ")}"` : "";
  }),
);

/** Colours given to a chart or a style in code. A variable can't take "1f" on its end, so that becomes a mix. */
const inCode = (source) =>
  source
    .replace(/`\$\{([^{}`]+)\}([0-9a-f]{2})`/g, (_, colour, a) => `\`color-mix(in oklab, \${${colour}} ${Math.round((parseInt(a, 16) / 255) * 100)}%, transparent)\``)
    .replace(/(["'])(#[0-9a-fA-F]{6})\1/g, (all, q, h) => {
      const name = { "#4d7cff": "chart-1", "#71717a": "muted-foreground", "#a1a1aa": "muted-foreground" }[h.toLowerCase()] ?? STATUS[h.toLowerCase()] ?? SURFACE[h.toLowerCase()];
      return name ? `${q}var(--${name})${q}` : all;
    })
    .replace(/(["'](?:1px (?:solid|dashed) )?)rgba\(255, ?255, ?255, ?([\d.]+)\)(?=["'])/g, (_, q, a) => `${q}var(--${a >= 0.3 ? "muted-foreground" : a >= 0.2 ? "subtle-foreground" : a >= 0.1 ? "border-strong" : a >= 0.07 ? "border" : "chart-grid"})`);

let changed = 0;
const files = APP.filter((d) => existsSync(d)).flatMap((d) => readdirSync(d, { recursive: true }).map((f) => `${d}/${f}`.replaceAll("\\", "/")));
for (const file of files.filter((f) => f.endsWith(".tsx"))) {
  const old = readFileSync(file, "utf8");
  if (!OLD.test(old)) continue;
  const coloursOnly = COLOURS_ONLY.test(file);
  let next = coloursOnly ? old : plain(old);
  next = next.replace(/"([^"\n]*)"|`([^`]*)`/g, (all, q, t) => {
    const text = q ?? t;
    if (!/(?:^|\s|:)(?:text|bg|border|divide|ring|rounded|font|shadow|tracking|fill|outline|decoration)-|tabular-nums/.test(text)) return all;
    return q !== undefined ? `"${restyle(text, coloursOnly)}"` : `\`${restyle(text, coloursOnly)}\``;
  });
  next = inCode(next);
  if (next !== old) {
    writeFileSync(file, next);
    changed++;
  }
}
console.log(`${changed} files moved to the new classes.`);
```


### Styles

This goes at the end of `app/globals.css`.

```css design/app-look.css
/* ===== App look (from Miso). Only for sign in, sign up and the signed-in app.
   Everything hangs on [data-app], so the landing page can't change. Keep it that way: no new values
   in :root, no --radius-* or --font-* in @theme. ===== */
@theme inline {
  /* New colour names only. The names above already exist and stay as they are. */
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-border-strong: var(--border-strong);
  --color-subtle-foreground: var(--subtle-foreground);
  --color-brand-foreground: var(--brand-foreground);
  --color-info: var(--info);
  --color-violet: var(--violet);
  --color-chart-grid: var(--chart-grid);
}

/* The second selector is for a data-theme="dark" inside the app: without it, the old colours come back there. */
[data-app],
[data-app] [data-theme="dark"] {
  /* surfaces, from the back to the front */
  --background: #0f0f0f; /* page */
  --sidebar: #121212; /* menu */
  --card: #141414; /* panels, fields */
  --popover: #1a1a1a; /* menus, dialogs */
  --muted: #1a1a1a; /* inset fills, empty tracks */
  --accent: #1d1d1d; /* hover, the current menu item */
  --secondary: #1d1d1d;
  --surface: #1a1a1a;
  --surface-2: #1d1d1d;

  /* lines */
  --border: #222222; /* cards, dividers */
  --border-strong: #2b2b2b; /* controls, menus, dialogs */
  --input: #2b2b2b;
  --ring: #8a8a8a; /* focus */

  /* text, from strong to faint */
  --foreground: #ededed;
  --card-foreground: #ededed;
  --popover-foreground: #ededed;
  --accent-foreground: #ededed;
  --secondary-foreground: #bcbcbc;
  --sidebar-foreground: #bcbcbc;
  --muted-foreground: #8a8a8a;
  --subtle-foreground: #5f5f5f;

  /* the accent is near-white: there is no brand colour */
  --primary: #ededed;
  --primary-foreground: #161616;
  --brand: #e8e8e8;
  --brand-foreground: #161616;
  --brand-soft: #e8e8e8;

  /* colour only where it means something */
  --success: #3ecf8e;
  --warning: #f5a524;
  --destructive: #f2555a;
  --danger: #f2555a;
  --info: #4c8dff;
  --violet: #a48bff;

  /* charts */
  --chart-1: #3987e5;
  --chart-2: #d95926;
  --chart-3: #199e70;
  --chart-4: #c98500;
  --chart-5: #8a8a8a;
  --chart-grid: #1f1f23;

  /* corners */
  --radius: 10px;
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 10px;
  --radius-xl: 14px;
  --radius-2xl: 18px;

  color-scheme: dark;
}

/* In the base layer, so any class on an element still wins */
@layer base {
  [data-app] {
    color: var(--foreground);
    font-family: var(--font-sans);
    -webkit-font-smoothing: antialiased;
  }
  [data-app],
  [data-app] *,
  [data-app] ::before,
  [data-app] ::after {
    border-color: var(--border);
    outline-color: color-mix(in oklab, var(--ring) 50%, transparent);
  }
}

[data-app] ::selection {
  background: color-mix(in oklab, var(--brand) 35%, transparent);
}

[data-app] * {
  scrollbar-width: thin;
  scrollbar-color: var(--border-strong) transparent;
}

/* Tracking for interface text; goes on the root of a page */
@utility ui-type {
  letter-spacing: -0.01em;
}

/* Numbers of equal width, so they don't jump */
@utility tabular {
  font-variant-numeric: tabular-nums;
}

/* Diagonal stripes: the empty part of a bar */
@utility hatch {
  background-image: repeating-linear-gradient(135deg, color-mix(in oklab, var(--foreground) 6%, transparent) 0 1px, transparent 1px 7px);
}

/* Soft dots behind a banner or a setup page */
@utility dot-grid {
  background-image: radial-gradient(color-mix(in oklab, var(--foreground) 9%, transparent) 1px, transparent 1px);
  background-size: 22px 22px;
}
```


### Basic components

One file per component, in `components/ui`. `alert.tsx` and `chart.tsx` aren't here because they stay as they are.

**`components/ui/accordion.tsx`** (new)

```tsx components/ui/accordion.tsx
"use client";

import { ChevronDownIcon } from "lucide-react";
import { Accordion as AccordionPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

const Accordion = (props: React.ComponentProps<typeof AccordionPrimitive.Root>) => <AccordionPrimitive.Root data-slot="accordion" {...props} />;

function AccordionItem({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return <AccordionPrimitive.Item data-slot="accordion-item" className={cn("border-b border-border last:border-b-0", className)} {...props} />;
}
function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn("flex flex-1 items-start justify-between gap-4 py-4 text-left text-[15px] font-medium text-foreground outline-none transition-all hover:text-white focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:pointer-events-none [&[data-state=open]>svg]:rotate-180", className)}
        {...props}
      >
        {children}
        <ChevronDownIcon className="pointer-events-none mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-200" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}
function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content data-slot="accordion-content" className="overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down" {...props}>
      <div className={cn("pb-4 pt-0 leading-relaxed text-muted-foreground", className)}>{children}</div>
    </AccordionPrimitive.Content>
  );
}

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };
```

**`components/ui/avatar.tsx`**

```tsx components/ui/avatar.tsx was:97121fac89
"use client";

import { Avatar as AvatarPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

function Avatar({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Root>) {
  return <AvatarPrimitive.Root data-slot="avatar" className={cn("relative flex size-8 shrink-0 overflow-hidden rounded-full", className)} {...props} />;
}
function AvatarImage({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Image>) {
  return <AvatarPrimitive.Image data-slot="avatar-image" className={cn("aspect-square size-full object-cover", className)} {...props} />;
}
function AvatarFallback({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Fallback>) {
  return <AvatarPrimitive.Fallback data-slot="avatar-fallback" className={cn("flex size-full items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-secondary-foreground", className)} {...props} />;
}

export { Avatar, AvatarFallback, AvatarImage };
```

**`components/ui/badge.tsx`**

```tsx components/ui/badge.tsx was:c3eebcf3e3
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11px] font-medium [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-border bg-muted text-secondary-foreground",
        outline: "border-border-strong text-secondary-foreground",
        brand: "border-brand/25 bg-brand/12 text-brand",
        success: "border-success/25 bg-success/12 text-success",
        warning: "border-warning/25 bg-warning/12 text-warning",
        destructive: "border-destructive/25 bg-destructive/12 text-destructive",
        violet: "border-violet/25 bg-violet/12 text-violet",
      },
    },
    defaultVariants: { variant: "secondary" },
  },
);

function Badge({ className, variant, asChild = false, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";
  return <Comp data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
```

**`components/ui/button.tsx`**

```tsx components/ui/button.tsx was:4852c75a68
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  // 7px corners, semibold text with tight tracking, metal and dark fills
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[7px] border border-transparent text-[12px] font-semibold tracking-[-0.01em] transition-[color,background-color,border-color,box-shadow,opacity,filter] outline-none select-none disabled:pointer-events-none disabled:opacity-50 focus-visible:ring-[3px] focus-visible:ring-ring/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // white metal: the main action
        default:
          "border-white/70 bg-[linear-gradient(180deg,#ffffff_0%,#f1f1f1_40%,#d2d2d2_100%)] text-[#161616] shadow-[0_2px_10px_rgba(0,0,0,0.55),inset_0_-1px_0_rgba(0,0,0,0.12)] hover:brightness-105",
        // mid-grey metal: stands out without competing with the main action
        brand:
          "border-[#5b5b5f] bg-[linear-gradient(180deg,#78787c_0%,#5a5a5e_45%,#434346_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(0,0,0,0.6)] hover:brightness-110",
        destructive: "border-[#7a2a2d] bg-[linear-gradient(180deg,#e0565b_0%,#c4383d_100%)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_1px_2px_rgba(0,0,0,0.6)] hover:brightness-110",
        // dark with a 1px top highlight
        outline: "border-[#2b2b2b] bg-[#1d1d1d] text-[#ededed] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-[#252525]",
        secondary: "border-[#2b2b2b] bg-[#1d1d1d] text-[#ededed] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-[#252525]",
        ghost: "font-medium text-secondary-foreground hover:bg-accent hover:text-foreground",
        link: "font-medium text-foreground underline decoration-[#4a4a4a] underline-offset-[3px] hover:decoration-[#8a8a8a]",
      },
      size: {
        default: "h-8 px-3 has-[>svg]:px-2.5",
        sm: "h-7 gap-1.5 px-2.5 text-[11.5px] has-[>svg]:px-2",
        lg: "h-10 px-5 text-[13px] has-[>svg]:px-4",
        icon: "size-8",
        "icon-sm": "size-7",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

/** `loading` shows a spinner and blocks the button. Not together with `asChild`. */
function Button({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean; loading?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} disabled={disabled || loading} {...props}>
      {asChild ? (
        children
      ) : (
        <>
          {loading && <LoaderCircle className="animate-spin" />}
          {children}
        </>
      )}
    </Comp>
  );
}

export { Button, buttonVariants };
```

**`components/ui/card.tsx`**

```tsx components/ui/card.tsx was:6f6f003eef
import * as React from "react";
import { cn } from "@/lib/utils";

function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card" className={cn("flex flex-col rounded-xl border bg-card text-card-foreground", className)} {...props} />;
}
function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1 px-4 pt-4 has-data-[slot=card-action]:grid-cols-[1fr_auto]", className)} {...props} />;
}
function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-title" className={cn("text-[13px] font-semibold leading-none text-foreground", className)} {...props} />;
}
function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-description" className={cn("text-xs text-muted-foreground", className)} {...props} />;
}
function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-action" className={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", className)} {...props} />;
}
function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-4 py-4", className)} {...props} />;
}
function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("flex items-center px-4 pb-4", className)} {...props} />;
}

export { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
```

**`components/ui/checkbox.tsx`**

```tsx components/ui/checkbox.tsx was:b2c06db162
"use client";

import { CheckIcon } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn("peer size-4 shrink-0 rounded-[4px] border border-border-strong bg-background/60 shadow-xs outline-none transition-shadow focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=checked]:text-brand-foreground", className)}
      {...props}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="flex items-center justify-center text-current">
        <CheckIcon className="size-3" strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
```

**`components/ui/collapsible.tsx`** (new)

```tsx components/ui/collapsible.tsx
"use client";

import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import type * as React from "react";

function Collapsible(props: React.ComponentProps<typeof CollapsiblePrimitive.Root>) {
  return <CollapsiblePrimitive.Root data-slot="collapsible" {...props} />;
}

function CollapsibleTrigger(props: React.ComponentProps<typeof CollapsiblePrimitive.CollapsibleTrigger>) {
  return <CollapsiblePrimitive.CollapsibleTrigger data-slot="collapsible-trigger" {...props} />;
}

function CollapsibleContent(props: React.ComponentProps<typeof CollapsiblePrimitive.CollapsibleContent>) {
  return <CollapsiblePrimitive.CollapsibleContent data-slot="collapsible-content" {...props} />;
}

export { Collapsible, CollapsibleContent, CollapsibleTrigger };
```

**`components/ui/command.tsx`**

```tsx components/ui/command.tsx was:fc21fe2383
"use client";

import { Command as CommandPrimitive } from "cmdk";
import { SearchIcon } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive data-slot="command" className={cn("flex h-full w-full flex-col overflow-hidden rounded-xl bg-popover text-popover-foreground", className)} {...props} />;
}
function CommandDialog({ title = "Command palette", description = "Search for a page", shouldFilter = true, children, ...props }: React.ComponentProps<typeof Dialog> & { title?: string; description?: string; shouldFilter?: boolean }) {
  return (
    <Dialog {...props}>
      <DialogContent className="top-[22%] translate-y-0 overflow-hidden p-0 sm:max-w-xl" showCloseButton={false}>
        <DialogHeader className="sr-only">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Command shouldFilter={shouldFilter} className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-subtle-foreground [&_[cmdk-group]]:px-1.5 [&_[cmdk-item]_svg]:size-4">
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  );
}
function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div data-slot="command-input-wrapper" className="flex h-12 items-center gap-2 border-b px-3.5">
      <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
      <CommandPrimitive.Input data-slot="command-input" className={cn("flex h-10 w-full bg-transparent text-sm outline-hidden placeholder:text-subtle-foreground disabled:cursor-not-allowed disabled:opacity-50", className)} {...props} />
    </div>
  );
}
function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
  return <CommandPrimitive.List data-slot="command-list" className={cn("max-h-[360px] scroll-py-1 overflow-y-auto overflow-x-hidden py-1.5", className)} {...props} />;
}
function CommandEmpty(props: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return <CommandPrimitive.Empty data-slot="command-empty" className="py-8 text-center text-[13px] text-muted-foreground" {...props} />;
}
function CommandGroup({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return <CommandPrimitive.Group data-slot="command-group" className={cn("overflow-hidden text-foreground", className)} {...props} />;
}
function CommandSeparator({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Separator>) {
  return <CommandPrimitive.Separator data-slot="command-separator" className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />;
}
function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn("relative flex cursor-default select-none items-center gap-2.5 rounded-md px-2 py-2 text-[13px] text-secondary-foreground outline-hidden data-[disabled=true]:pointer-events-none data-[selected=true]:bg-accent data-[selected=true]:text-foreground data-[disabled=true]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='text-'])]:text-muted-foreground", className)}
      {...props}
    />
  );
}
function CommandShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="command-shortcut" className={cn("ml-auto text-[11px] tracking-widest text-subtle-foreground", className)} {...props} />;
}

export { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut };
```

**`components/ui/dialog.tsx`**

```tsx components/ui/dialog.tsx was:5adefae6db
"use client";

import { XIcon } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

const Dialog = (props: React.ComponentProps<typeof DialogPrimitive.Root>) => <DialogPrimitive.Root data-slot="dialog" {...props} />;
const DialogTrigger = (props: React.ComponentProps<typeof DialogPrimitive.Trigger>) => <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
const DialogPortal = (props: React.ComponentProps<typeof DialogPrimitive.Portal>) => <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
const DialogClose = (props: React.ComponentProps<typeof DialogPrimitive.Close>) => <DialogPrimitive.Close data-slot="dialog-close" {...props} />;

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return <DialogPrimitive.Overlay data-slot="dialog-overlay" className={cn("fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0", className)} {...props} />;
}
function DialogContent({ className, children, showCloseButton = true, ...props }: React.ComponentProps<typeof DialogPrimitive.Content> & { showCloseButton?: boolean }) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        data-theme="dark"
        data-app
        className={cn(
          "fixed left-1/2 top-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-xl border border-border-strong bg-popover p-5 shadow-2xl shadow-black/50 duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 sm:max-w-lg",
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close data-slot="dialog-close" className="absolute right-3 top-3 rounded-md p-1 text-muted-foreground opacity-80 transition hover:bg-accent hover:text-foreground focus:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/40">
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}
function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialog-header" className={cn("flex flex-col gap-1.5 text-left", className)} {...props} />;
}
function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialog-footer" className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)} {...props} />;
}
function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={cn("text-[15px] font-semibold leading-none", className)} {...props} />;
}
function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description data-slot="dialog-description" className={cn("text-[13px] text-muted-foreground", className)} {...props} />;
}

export { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger };
```

**`components/ui/dropdown-menu.tsx`**

```tsx components/ui/dropdown-menu.tsx was:a66d12a044
"use client";

import { Check, ChevronRight } from "lucide-react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

const DropdownMenu = (props: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) => <DropdownMenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
const DropdownMenuTrigger = (props: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>) => <DropdownMenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />;
const DropdownMenuGroup = (props: React.ComponentProps<typeof DropdownMenuPrimitive.Group>) => <DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
const DropdownMenuSub = (props: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>) => <DropdownMenuPrimitive.Sub data-slot="dropdown-menu-sub" {...props} />;
const DropdownMenuRadioGroup = (props: React.ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>) => <DropdownMenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props} />;

function DropdownMenuContent({ className, sideOffset = 6, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        data-theme="dark"
        data-app
        sideOffset={sideOffset}
        className={cn(
          "z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-[10rem] origin-(--radix-dropdown-menu-content-transform-origin) overflow-y-auto overflow-x-hidden rounded-lg border border-border-strong bg-popover p-1 text-popover-foreground shadow-xl shadow-black/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}
function DropdownMenuItem({ className, inset, variant = "default", ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & { inset?: boolean; variant?: "default" | "destructive" }) {
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        "relative flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-secondary-foreground outline-hidden focus:bg-accent focus:text-foreground data-[disabled]:pointer-events-none data-[inset]:pl-8 data-[variant=destructive]:text-destructive data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_svg:not([class*='text-'])]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}
function DropdownMenuCheckboxItem({ className, children, checked, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem>) {
  return (
    <DropdownMenuPrimitive.CheckboxItem data-slot="dropdown-menu-checkbox-item" className={cn("relative flex cursor-default select-none items-center gap-2 rounded-md py-1.5 pl-8 pr-2 text-[13px] outline-hidden focus:bg-accent data-[disabled]:pointer-events-none data-[disabled]:opacity-50", className)} checked={checked} {...props}>
      <span className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <Check className="size-3.5" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.CheckboxItem>
  );
}
function DropdownMenuRadioItem({ className, children, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.RadioItem>) {
  return (
    <DropdownMenuPrimitive.RadioItem data-slot="dropdown-menu-radio-item" className={cn("relative flex cursor-default select-none items-center gap-2 rounded-md py-1.5 pl-8 pr-2 text-[13px] text-secondary-foreground outline-hidden focus:bg-accent focus:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50", className)} {...props}>
      <span className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <Check className="size-3.5" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.RadioItem>
  );
}
function DropdownMenuLabel({ className, inset, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Label> & { inset?: boolean }) {
  return <DropdownMenuPrimitive.Label data-slot="dropdown-menu-label" data-inset={inset} className={cn("px-2 py-1.5 text-[11px] font-medium uppercase tracking-wide text-subtle-foreground data-[inset]:pl-8", className)} {...props} />;
}
function DropdownMenuSeparator({ className, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return <DropdownMenuPrimitive.Separator data-slot="dropdown-menu-separator" className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />;
}
function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="dropdown-menu-shortcut" className={cn("ml-auto text-[11px] tracking-widest text-subtle-foreground", className)} {...props} />;
}
function DropdownMenuSubTrigger({ className, inset, children, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.SubTrigger> & { inset?: boolean }) {
  return (
    <DropdownMenuPrimitive.SubTrigger data-slot="dropdown-menu-sub-trigger" data-inset={inset} className={cn("flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-[13px] outline-hidden focus:bg-accent data-[state=open]:bg-accent data-[inset]:pl-8", className)} {...props}>
      {children}
      <ChevronRight className="ml-auto size-3.5" />
    </DropdownMenuPrimitive.SubTrigger>
  );
}
function DropdownMenuSubContent({ className, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.SubContent>) {
  return <DropdownMenuPrimitive.SubContent data-slot="dropdown-menu-sub-content" data-theme="dark" data-app className={cn("z-50 min-w-[8rem] rounded-lg border border-border-strong bg-popover p-1 shadow-xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0", className)} {...props} />;
}

export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
};
```

**`components/ui/input.tsx`**

```tsx components/ui/input.tsx was:6457a82f45
import * as React from "react";
import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-8 w-full min-w-0 rounded-[7px] border border-input bg-card px-2.5 py-1 text-[13px] text-foreground shadow-xs outline-none transition-[color,box-shadow,border-color] placeholder:text-subtle-foreground selection:bg-brand/30 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-foreground disabled:cursor-not-allowed disabled:opacity-50",
        "focus-visible:border-[#5b5b5f] focus-visible:ring-[3px] focus-visible:ring-white/[0.06]",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
```

**`components/ui/kbd.tsx`**

```tsx components/ui/kbd.tsx was:dc0c6ee156
import { cn } from "@/lib/utils";

function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return <kbd data-slot="kbd" className={cn("pointer-events-none inline-flex h-5 min-w-5 select-none items-center justify-center gap-1 rounded border border-border-strong bg-muted px-1 font-sans text-[10px] font-medium text-muted-foreground", className)} {...props} />;
}

export { Kbd };
```

**`components/ui/label.tsx`**

```tsx components/ui/label.tsx was:29c6413bfe
"use client";

import { Label as LabelPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return <LabelPrimitive.Root data-slot="label" className={cn("flex select-none items-center gap-2 text-xs font-medium text-secondary-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-50", className)} {...props} />;
}

export { Label };
```

**`components/ui/popover.tsx`**

```tsx components/ui/popover.tsx was:26cae5d252
"use client";

import { Popover as PopoverPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

const Popover = (props: React.ComponentProps<typeof PopoverPrimitive.Root>) => <PopoverPrimitive.Root data-slot="popover" {...props} />;
const PopoverTrigger = (props: React.ComponentProps<typeof PopoverPrimitive.Trigger>) => <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;

function PopoverContent({ className, align = "center", sideOffset = 6, ...props }: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        data-theme="dark"
        data-app
        align={align}
        sideOffset={sideOffset}
        className={cn("z-50 w-72 origin-(--radix-popover-content-transform-origin) rounded-xl border border-border-strong bg-popover p-3 text-popover-foreground shadow-xl shadow-black/40 outline-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95", className)}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}

export { Popover, PopoverContent, PopoverTrigger };
```

**`components/ui/progress.tsx`**

```tsx components/ui/progress.tsx was:0f764758bc
"use client";

import { Progress as ProgressPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

function Progress({ className, value, indicatorClassName, ...props }: React.ComponentProps<typeof ProgressPrimitive.Root> & { indicatorClassName?: string }) {
  return (
    <ProgressPrimitive.Root data-slot="progress" className={cn("relative h-1.5 w-full overflow-hidden rounded-full bg-muted", className)} value={value} {...props}>
      <ProgressPrimitive.Indicator data-slot="progress-indicator" className={cn("h-full w-full flex-1 rounded-full bg-brand transition-transform duration-500 ease-out", indicatorClassName)} style={{ transform: `translateX(-${100 - (value || 0)}%)` }} />
    </ProgressPrimitive.Root>
  );
}

export { Progress };
```

**`components/ui/scroll-area.tsx`** (new)

```tsx components/ui/scroll-area.tsx
"use client";

import { ScrollArea as ScrollAreaPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

function ScrollArea({ className, children, ...props }: React.ComponentProps<typeof ScrollAreaPrimitive.Root>) {
  return (
    <ScrollAreaPrimitive.Root data-slot="scroll-area" className={cn("relative overflow-hidden", className)} {...props}>
      <ScrollAreaPrimitive.Viewport data-slot="scroll-area-viewport" className="size-full rounded-[inherit] outline-none">
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar />
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
}
function ScrollBar({ className, orientation = "vertical", ...props }: React.ComponentProps<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>) {
  return (
    <ScrollAreaPrimitive.ScrollAreaScrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      className={cn("flex touch-none select-none p-px transition-colors", orientation === "vertical" && "h-full w-2 border-l border-l-transparent", orientation === "horizontal" && "h-2 flex-col border-t border-t-transparent", className)}
      {...props}
    >
      <ScrollAreaPrimitive.ScrollAreaThumb data-slot="scroll-area-thumb" className="relative flex-1 rounded-full bg-border-strong" />
    </ScrollAreaPrimitive.ScrollAreaScrollbar>
  );
}

export { ScrollArea, ScrollBar };
```

**`components/ui/select.tsx`**

```tsx components/ui/select.tsx was:088403b149
"use client";

import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

const Select = (props: React.ComponentProps<typeof SelectPrimitive.Root>) => <SelectPrimitive.Root data-slot="select" {...props} />;
const SelectGroup = (props: React.ComponentProps<typeof SelectPrimitive.Group>) => <SelectPrimitive.Group data-slot="select-group" {...props} />;
const SelectValue = (props: React.ComponentProps<typeof SelectPrimitive.Value>) => <SelectPrimitive.Value data-slot="select-value" {...props} />;

function SelectTrigger({ className, size = "default", children, ...props }: React.ComponentProps<typeof SelectPrimitive.Trigger> & { size?: "sm" | "default" }) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "flex w-fit items-center justify-between gap-2 whitespace-nowrap rounded-[7px] border border-input bg-card px-2.5 text-[13px] text-foreground shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-[#5b5b5f] focus-visible:ring-[3px] focus-visible:ring-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50 data-[placeholder]:text-subtle-foreground data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:text-xs *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="size-3.5 opacity-60" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}
function SelectContent({ className, children, position = "popper", ...props }: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        data-theme="dark"
        data-app
        className={cn(
          "relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-y-auto overflow-x-hidden rounded-lg border border-border-strong bg-popover text-popover-foreground shadow-xl shadow-black/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          position === "popper" && "data-[side=bottom]:translate-y-1 data-[side=top]:-translate-y-1",
          className,
        )}
        position={position}
        {...props}
      >
        <SelectPrimitive.ScrollUpButton className="flex cursor-default items-center justify-center py-1">
          <ChevronUpIcon className="size-3.5" />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport className={cn("p-1", position === "popper" && "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1")}>{children}</SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="flex cursor-default items-center justify-center py-1">
          <ChevronDownIcon className="size-3.5" />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}
function SelectItem({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn("relative flex w-full cursor-default select-none items-center gap-2 rounded-md py-1.5 pl-2 pr-8 text-[13px] text-secondary-foreground outline-hidden focus:bg-accent focus:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50", className)}
      {...props}
    >
      <span className="absolute right-2 flex size-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-3.5" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}
function SelectLabel({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return <SelectPrimitive.Label data-slot="select-label" className={cn("px-2 py-1.5 text-[11px] text-subtle-foreground", className)} {...props} />;
}
function SelectSeparator({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return <SelectPrimitive.Separator data-slot="select-separator" className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)} {...props} />;
}

export { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue };
```

**`components/ui/separator.tsx`** (new)

```tsx components/ui/separator.tsx
"use client";

import { Separator as SeparatorPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

function Separator({ className, orientation = "horizontal", decorative = true, ...props }: React.ComponentProps<typeof SeparatorPrimitive.Root>) {
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative={decorative}
      orientation={orientation}
      className={cn("shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-px", className)}
      {...props}
    />
  );
}

export { Separator };
```

**`components/ui/sheet.tsx`**

```tsx components/ui/sheet.tsx was:ed7fa04cf1
"use client";

import { XIcon } from "lucide-react";
import { Dialog as SheetPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

const Sheet = (props: React.ComponentProps<typeof SheetPrimitive.Root>) => <SheetPrimitive.Root data-slot="sheet" {...props} />;
const SheetTrigger = (props: React.ComponentProps<typeof SheetPrimitive.Trigger>) => <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
const SheetClose = (props: React.ComponentProps<typeof SheetPrimitive.Close>) => <SheetPrimitive.Close data-slot="sheet-close" {...props} />;

function SheetContent({ className, children, side = "right", showCloseButton = true, ...props }: React.ComponentProps<typeof SheetPrimitive.Content> & { side?: "top" | "right" | "bottom" | "left"; showCloseButton?: boolean }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-theme="dark"
        data-app
        className={cn(
          "fixed z-50 flex flex-col gap-4 bg-sidebar shadow-2xl transition ease-in-out data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:duration-200 data-[state=open]:duration-300",
          side === "right" && "inset-y-0 right-0 h-full w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm",
          side === "left" && "inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-xs",
          side === "top" && "inset-x-0 top-0 h-auto border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
          side === "bottom" && "inset-x-0 bottom-0 h-auto border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close className="absolute right-3 top-3 rounded-md p-1 text-muted-foreground transition hover:bg-accent hover:text-foreground focus:outline-hidden">
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}
function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn("flex flex-col gap-1.5 p-4", className)} {...props} />;
}
function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return <SheetPrimitive.Title data-slot="sheet-title" className={cn("font-semibold", className)} {...props} />;
}
function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return <SheetPrimitive.Description data-slot="sheet-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

export { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger };
```

**`components/ui/skeleton.tsx`**

```tsx components/ui/skeleton.tsx was:db46a65d4a
import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />;
}

export { Skeleton };
```

**`components/ui/slider.tsx`** (new)

```tsx components/ui/slider.tsx
"use client";

import { Slider as SliderPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

function Slider({ className, defaultValue, value, min = 0, max = 100, "aria-label": label, "aria-labelledby": labelledBy, ...props }: React.ComponentProps<typeof SliderPrimitive.Root>) {
  const values = React.useMemo(() => (Array.isArray(value) ? value : Array.isArray(defaultValue) ? defaultValue : [min, max]), [value, defaultValue, min, max]);
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn("relative flex w-full touch-none select-none items-center data-[disabled]:opacity-50", className)}
      {...props}
    >
      <SliderPrimitive.Track data-slot="slider-track" className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-muted">
        <SliderPrimitive.Range data-slot="slider-range" className="absolute h-full bg-brand" />
      </SliderPrimitive.Track>
      {Array.from({ length: values.length }, (_, i) => (
        <SliderPrimitive.Thumb key={i} aria-label={label} aria-labelledby={labelledBy} data-slot="slider-thumb" className="block size-4 shrink-0 rounded-full border-2 border-brand bg-white shadow-sm transition-[box-shadow] hover:ring-4 hover:ring-brand/20 focus-visible:outline-hidden focus-visible:ring-4 focus-visible:ring-brand/30" />
      ))}
    </SliderPrimitive.Root>
  );
}

export { Slider };
```

**`components/ui/sonner.tsx`**

```tsx components/ui/sonner.tsx was:6545316e8b
"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast: "!rounded-lg !border !border-border-strong !bg-popover !text-foreground !shadow-xl !shadow-black/40 !text-[13px]",
          description: "!text-muted-foreground",
          error: "!border-destructive/40",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
```

**`components/ui/switch.tsx`** (new)

```tsx components/ui/switch.tsx
"use client";

import { Switch as SwitchPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn("peer inline-flex h-[18px] w-8 shrink-0 items-center rounded-full border border-transparent shadow-xs outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-brand data-[state=unchecked]:bg-input", className)}
      {...props}
    >
      <SwitchPrimitive.Thumb data-slot="switch-thumb" className="pointer-events-none block size-3.5 rounded-full bg-[#bcbcbc] ring-0 transition-[translate,background-color] data-[state=checked]:bg-[#161616] data-[state=checked]:translate-x-[calc(100%-1px)] data-[state=unchecked]:translate-x-px" />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
```

**`components/ui/table.tsx`**

```tsx components/ui/table.tsx was:669c0812f8
import * as React from "react";
import { cn } from "@/lib/utils";

function Table({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <div data-slot="table-container" className="relative w-full overflow-x-auto">
      <table data-slot="table" className={cn("w-full caption-bottom text-[13px]", className)} {...props} />
    </div>
  );
}
const TableHeader = ({ className, ...props }: React.ComponentProps<"thead">) => <thead data-slot="table-header" className={cn("[&_tr]:border-b", className)} {...props} />;
const TableBody = ({ className, ...props }: React.ComponentProps<"tbody">) => <tbody data-slot="table-body" className={cn("[&_tr:last-child]:border-0", className)} {...props} />;
const TableRow = ({ className, ...props }: React.ComponentProps<"tr">) => <tr data-slot="table-row" className={cn("border-b transition-colors hover:bg-accent/40 data-[state=selected]:bg-accent", className)} {...props} />;
const TableHead = ({ className, ...props }: React.ComponentProps<"th">) => <th data-slot="table-head" className={cn("h-9 whitespace-nowrap px-3 text-left align-middle text-[11px] font-medium uppercase tracking-wide text-subtle-foreground", className)} {...props} />;
const TableCell = ({ className, ...props }: React.ComponentProps<"td">) => <td data-slot="table-cell" className={cn("whitespace-nowrap px-3 py-2.5 align-middle", className)} {...props} />;

export { Table, TableBody, TableCell, TableHead, TableHeader, TableRow };
```

**`components/ui/tabs.tsx`**

```tsx components/ui/tabs.tsx was:41de8fd246
"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Tabs as TabsPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn("flex flex-col gap-3", className)} {...props} />;
}

/** `line`: the underlined tabs of a page. `default`: a small segmented control, for a filter in a card header. */
const tabsListVariants = cva("group/tabs-list inline-flex items-center text-muted-foreground", {
  variants: {
    variant: {
      default: "w-fit rounded-lg border bg-card p-0.5",
      line: "h-10 w-full gap-1 overflow-x-auto border-b border-border",
    },
  },
  defaultVariants: { variant: "default" },
});

function TabsList({ className, variant = "default", ...props }: React.ComponentProps<typeof TabsPrimitive.List> & VariantProps<typeof tabsListVariants>) {
  return <TabsPrimitive.List data-slot="tabs-list" data-variant={variant} className={cn(tabsListVariants({ variant }), className)} {...props} />;
}

function TabsTrigger({ className, onMouseDown, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      onMouseDown={(e) => {
        onMouseDown?.(e);
        // Radix focuses the tab by script, which browsers show as keyboard focus; a click needs no ring
        if (e.button === 0) e.currentTarget.focus({ focusVisible: false } as FocusOptions);
      }}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap text-muted-foreground outline-none transition-colors hover:text-secondary-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-foreground [&_svg]:size-3.5 [&_svg]:shrink-0",
        "group-data-[variant=default]/tabs-list:rounded-md group-data-[variant=default]/tabs-list:px-2.5 group-data-[variant=default]/tabs-list:py-1 group-data-[variant=default]/tabs-list:text-xs group-data-[variant=default]/tabs-list:data-[state=active]:bg-accent",
        "group-data-[variant=line]/tabs-list:-mb-px group-data-[variant=line]/tabs-list:h-10 group-data-[variant=line]/tabs-list:border-b-2 group-data-[variant=line]/tabs-list:border-transparent group-data-[variant=line]/tabs-list:px-2.5 group-data-[variant=line]/tabs-list:text-[13px] group-data-[variant=line]/tabs-list:font-medium group-data-[variant=line]/tabs-list:data-[state=active]:border-foreground",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cn("flex-1 outline-none", className)} {...props} />;
}

export { Tabs, TabsContent, TabsList, TabsTrigger, tabsListVariants };
```

**`components/ui/textarea.tsx`**

```tsx components/ui/textarea.tsx was:42723fbb1a
import * as React from "react";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-[7px] border border-input bg-card px-2.5 py-2 text-[13px] leading-relaxed text-foreground shadow-xs outline-none transition-[color,box-shadow,border-color] placeholder:text-subtle-foreground focus-visible:border-[#5b5b5f] focus-visible:ring-[3px] focus-visible:ring-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
```

**`components/ui/toggle-group.tsx`** (new)

```tsx components/ui/toggle-group.tsx
"use client";

import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

/** Pill-style multi/single select, used for roles, work modes, sizes. */
function ToggleGroup({ className, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Root>) {
  return <ToggleGroupPrimitive.Root data-slot="toggle-group" className={cn("flex flex-wrap gap-1.5", className)} {...props} />;
}
function ToggleGroupItem({ className, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border border-border-strong bg-card px-3 text-[13px] text-secondary-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 data-[state=on]:border-brand/50 data-[state=on]:bg-brand/12 data-[state=on]:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export { ToggleGroup, ToggleGroupItem };
```

**`components/ui/tooltip.tsx`**

```tsx components/ui/tooltip.tsx was:33e44da1b6
"use client";

import { Tooltip as TooltipPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

function TooltipProvider({ delayDuration = 150, ...props }: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return <TooltipPrimitive.Provider data-slot="tooltip-provider" delayDuration={delayDuration} {...props} />;
}
function Tooltip(props: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}
function TooltipTrigger(props: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}
function TooltipContent({ className, sideOffset = 6, children, ...props }: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        data-theme="dark"
        data-app
        sideOffset={sideOffset}
        className={cn(
          "z-50 w-fit max-w-xs origin-(--radix-tooltip-content-transform-origin) text-balance rounded-md border border-border-strong bg-popover px-2 py-1 text-[11px] text-foreground shadow-lg animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          className,
        )}
        {...props}
      >
        {children}
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
```


### Blocks

Made from the basic components. Pages use these first.

**`components/app/AppPage.tsx`**

```tsx components/app/AppPage.tsx was:2da0526252
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Content frame for the pages inside the app (DashboardShell draws the menu and the top bar), with an
 * optional header: a way back, the title, one line under it and actions on the right.
 */
export function AppPage({
  title,
  description,
  actions,
  icon: Icon,
  back,
  children,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  icon?: LucideIcon;
  back?: { href: string; label: string };
  children: ReactNode;
  className?: string;
}) {
  return (
    <main data-theme="dark" className={cn("mx-auto w-full max-w-6xl px-4 py-6 text-foreground md:px-8 md:py-8", className)}>
      {back ? (
        <Link href={back.href} className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-3.5" />
          {back.label}
        </Link>
      ) : null}
      {title ? (
        <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            {Icon ? (
              <span className="grid size-9 shrink-0 place-items-center rounded-lg border bg-muted text-muted-foreground">
                <Icon className="size-4" />
              </span>
            ) : null}
            <div className="min-w-0">
              <h1 className="m-0 text-[22px] font-medium leading-[28px] tracking-[-0.04em]">{title}</h1>
              {description ? <p className="m-0 mt-1 max-w-[640px] text-[13px] leading-5 text-muted-foreground">{description}</p> : null}
            </div>
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2 sm:max-w-[60%] sm:shrink-0">{actions}</div> : null}
        </header>
      ) : null}
      {children}
    </main>
  );
}

/** The bordered surface of every panel. */
export const panel = "rounded-xl border bg-card";

/** Heading row at the top of a panel, with optional text on the right. */
export function PanelTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex min-h-[46px] items-center justify-between gap-3 border-b px-4 py-3">
      <h2 className="m-0 text-[13px] font-medium tracking-[-0.01em]">{children}</h2>
      {aside ? <div className="flex items-center gap-2 text-xs text-muted-foreground">{aside}</div> : null}
    </div>
  );
}

/** Centred message for a place with nothing in it yet. */
export function EmptyState({ title, body, children, className, icon: Icon }: { title: ReactNode; body?: ReactNode; children?: ReactNode; className?: string; icon?: LucideIcon }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 px-6 py-12 text-center", className)}>
      {Icon ? (
        <span className="mb-1 grid size-10 place-items-center rounded-lg border bg-muted text-muted-foreground">
          <Icon className="size-4" />
        </span>
      ) : null}
      <p className="m-0 text-[13px] font-medium">{title}</p>
      {body ? <p className="m-0 max-w-sm text-xs leading-relaxed text-muted-foreground">{body}</p> : null}
      {children ? <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  );
}
```

**`components/app/kit.tsx`**

```tsx components/app/kit.tsx was:79b6ab079b
"use client";

/** Small building blocks shared by the cards of the app. */

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export const ease = [0.22, 1, 0.36, 1] as const;

export function InfoTip({ children }: { children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label="More info" className="grid size-4 cursor-help place-items-center rounded-full text-subtle-foreground transition-colors hover:text-secondary-foreground">
          <Info className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-[240px] leading-[1.45]">{children}</TooltipContent>
    </Tooltip>
  );
}

/** Bordered card with an optional header row. */
export function Card({
  title,
  hint,
  aside,
  children,
  className,
  bodyClassName,
  delay = 0,
}: {
  title?: ReactNode;
  hint?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  delay?: number;
}) {
  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay, ease }} className={cn("flex min-w-0 flex-col rounded-xl border bg-card", className)}>
      {title ? (
        <header className="flex min-h-[46px] items-center justify-between gap-3 px-4 pt-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <h2 className="m-0 truncate text-[13px] font-medium tracking-[-0.01em] text-foreground">{title}</h2>
            {hint ? <InfoTip>{hint}</InfoTip> : null}
          </div>
          {aside ? <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">{aside}</div> : null}
        </header>
      ) : null}
      <div className={cn("flex-1", bodyClassName)}>{children}</div>
    </motion.section>
  );
}

/** Small label for card headers ("Last 10 reports"). */
export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-md border bg-muted/60 px-2 text-[11px] font-medium text-secondary-foreground", className)}>{children}</span>;
}

/** Progress ring with a value in the middle. */
export function Ring({ value, size = 36, stroke = 3, color = "var(--foreground)", children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border-strong)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(100, value)) / 100) }}
          transition={{ duration: 0.9, ease }}
        />
      </svg>
      <span className={cn("absolute inset-0 grid place-items-center font-semibold tabular text-foreground", size >= 60 ? "text-lg" : size >= 40 ? "text-[13px]" : "text-[11px]")}>{children}</span>
    </span>
  );
}

/** Colour for a score out of 100. The limits are DevPrep's own; only the colours are new. */
export const scoreColor = (score: number) => (score >= 80 ? "var(--success)" : score >= 60 ? "var(--info)" : score >= 40 ? "var(--warning)" : "var(--destructive)");
```

**`components/app/blocks.tsx`** (new)

```tsx components/app/blocks.tsx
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
```


### Frame

**`components/dashboard/DashboardShell.tsx`**

```tsx components/dashboard/DashboardShell.tsx was:05c05f3bd2
"use client";

/**
 * Frame for every page inside the app: one rounded panel on a near-black edge, with the icon column, the
 * menu, a 48px top bar (where you are, search, one button) and the page, which scrolls on its own. The
 * live interview room is full screen, so it gets no frame at all.
 */

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Mic, PanelLeft, Search } from "lucide-react";
import { MotionConfig } from "motion/react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAccount } from "@/hooks/useAccount";
import { getInsights, type Insights } from "@/lib/insights";
import { AppRail, AppSidebar } from "./AppSidebar";
import { CommandMenu } from "./CommandMenu";
import { activeItem } from "./nav";

const COLLAPSE_KEY = "devprep-sidebar-collapsed";
/** The dark edge around the panel. */
const EDGE = "#090909";

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { account, signOut } = useAccount();
  const [insights, setInsights] = useState<Insights | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [isMac, setIsMac] = useState(true);

  // per-viewer preferences, read after mount so the server render matches
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      /* ignore */
    }
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !c;
    });
  }, []);

  // menu extras (recent roles, streak); the overview shares this request through the cache
  useEffect(() => {
    if (!account?.signedIn) return;
    let alive = true;
    getInsights()
      .then((i) => alive && setInsights(i))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [account?.signedIn, pathname]);

  // The root layout paints the body white for the landing page; inside the app it should
  // stay dark even when the page overscrolls.
  useEffect(() => {
    const body = document.body;
    const previous = body.style.backgroundColor;
    body.style.backgroundColor = EDGE;
    return () => {
      body.style.backgroundColor = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (pathname.endsWith("/session")) return <>{children}</>;

  const current = activeItem(pathname);
  // Where this button would lead to where they are, the page has its own
  const startButton = !pathname.startsWith("/dashboard/ai-interview");

  return (
    <TooltipProvider delayDuration={150}>
      <div data-theme="dark" data-app className="ui-type flex h-dvh overflow-hidden bg-[#090909] font-sans text-[13px] text-foreground md:p-1.5">
        <div className="flex min-w-0 flex-1 overflow-hidden bg-sidebar md:rounded-2xl md:border">
          <AppRail account={account} menuOpen={!collapsed} onSignOut={signOut} />
          {!collapsed && (
            <aside aria-label="Menu" className="hidden w-[232px] shrink-0 border-x lg:block">
              <AppSidebar account={account} insights={insights} onSignOut={signOut} />
            </aside>
          )}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetContent side="left" showCloseButton={false} className="w-[264px] gap-0 p-0">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <AppSidebar account={account} insights={insights} onSignOut={signOut} onNavigate={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>

          <div className={`flex min-w-0 flex-1 flex-col bg-background ${collapsed ? "md:border-l" : "md:border-l lg:border-l-0"}`}>
            <header className="flex h-12 shrink-0 items-center gap-3 border-b px-3 md:px-4">
              <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
                <Menu />
              </Button>
              <Button variant="ghost" size="icon-sm" className="hidden lg:inline-flex" aria-label={collapsed ? "Show the menu" : "Hide the menu"} aria-expanded={!collapsed} onClick={toggleCollapsed}>
                <PanelLeft />
              </Button>

              <nav aria-label="Breadcrumb" className="hidden min-w-0 shrink-0 items-center gap-1.5 text-[13px] sm:flex">
                <Link href="/dashboard" className="text-muted-foreground transition-colors hover:text-foreground">
                  DevPrep
                </Link>
                {current && (
                  <>
                    <span aria-hidden className="text-subtle-foreground">
                      /
                    </span>
                    <span className="truncate font-medium text-foreground">{current.label}</span>
                  </>
                )}
              </nav>

              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="mx-auto flex h-8 w-full min-w-0 max-w-[380px] cursor-pointer items-center gap-2 rounded-lg border bg-card px-2.5 text-[13px] text-subtle-foreground outline-none transition-colors hover:border-border-strong hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Search className="size-3.5 shrink-0" />
                <span className="truncate">Search pages, roles, problems…</span>
                <Kbd className="ml-auto hidden sm:inline-flex">{isMac ? "⌘K" : "Ctrl K"}</Kbd>
              </button>

              {startButton && (
                // White on the overview only: every other page has a main button of its own
                <Link href="/dashboard/ai-interview" aria-label="Start interview" className={buttonVariants({ variant: pathname === "/dashboard" ? "default" : "outline" })}>
                  <Mic /> <span className="hidden sm:inline">Start interview</span>
                </Link>
              )}
            </header>

            {/* The pages bring their own <main> */}
            <div className="relative min-h-0 flex-1 overflow-y-auto">
              <MotionConfig reducedMotion="user">{children}</MotionConfig>
            </div>
          </div>
        </div>

        <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} onSignOut={account?.signedIn ? signOut : undefined} />
      </div>
    </TooltipProvider>
  );
}
```

**`components/dashboard/AppSidebar.tsx`**

```tsx components/dashboard/AppSidebar.tsx was:cfb6eda7a3
"use client";

/**
 * The two parts of the menu, on one surface:
 * AppRail, the 52px column of icons on the far left (help, settings, account, and the pages whenever the
 * wide menu isn't there), and AppSidebar, the 232px menu with names. On a phone the sheet shows AppSidebar.
 */

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleHelp, Flame, LogIn, LogOut, Plus, Settings, type LucideIcon } from "lucide-react";
import { LogoTile } from "@/components/brand/Logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Account } from "@/hooks/useAccount";
import type { Insights } from "@/lib/insights";
import { roleTitle } from "@/lib/interview/report";
import { cn } from "@/lib/utils";
import { NAV_GROUPS, NAV_ITEMS, activeItem, roleColor } from "./nav";

const HOW = "/dashboard/ai-interview/how-it-works";
const SETTINGS = "/dashboard/settings";
const signInHref = (pathname: string) => `/auth/signin?next=${encodeURIComponent(pathname)}`;

// ------------------------------------------------------------------ rail
const RAIL_BUTTON = "flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

function RailLink({ href, label, icon: Icon, active, className }: { href: string; label: string; icon: LucideIcon; active?: boolean; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link href={href} aria-label={label} aria-current={active ? "page" : undefined} className={cn(RAIL_BUTTON, active && "bg-accent text-foreground", className)}>
          <Icon className="size-[18px]" />
        </Link>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

export function AppRail({ account, menuOpen, onSignOut }: { account: Account | null; menuOpen: boolean; onSignOut: () => void }) {
  const pathname = usePathname();
  const active = activeItem(pathname);
  return (
    <nav aria-label="Primary" className="hidden w-[52px] shrink-0 flex-col items-center gap-1 py-3 md:flex">
      <Link href="/dashboard" aria-label="DevPrep overview" className="mb-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <LogoTile />
      </Link>
      {/* On a wide screen the menu next to it has these */}
      {NAV_ITEMS.map((item) => (
        <RailLink key={item.href} {...item} active={active?.href === item.href} className={menuOpen ? "lg:hidden" : undefined} />
      ))}
      <div className="mt-auto flex flex-col items-center gap-1">
        <RailLink href={HOW} label="How it works" icon={CircleHelp} active={pathname === HOW} />
        <RailLink href={SETTINGS} label="Settings" icon={Settings} active={active?.href === SETTINGS} />
        {account?.signedIn ? (
          <DropdownMenu>
            <DropdownMenuTrigger aria-label="Account menu" className="mt-1 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Avatar className="size-8 border border-border-strong">
                <AvatarFallback>{account.initials}</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="right" align="end" className="w-56">
              <DropdownMenuLabel className="normal-case tracking-normal">
                <p className="m-0 truncate text-[13px] font-medium text-foreground">{account.name || "Your account"}</p>
                <p className="m-0 text-[11px] font-normal text-muted-foreground">Free · Early access</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={SETTINGS}>
                  <Settings /> Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={HOW}>
                  <CircleHelp /> How it works
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onSignOut}>
                <LogOut /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : account ? (
          <RailLink href={signInHref(pathname)} label="Sign in" icon={LogIn} />
        ) : (
          <div className="size-9" />
        )}
      </div>
    </nav>
  );
}

// ------------------------------------------------------------------ menu
const ROW = "flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-md px-2 text-left text-[13px] text-sidebar-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground";
const ROW_ON = "bg-accent font-medium text-foreground [&>svg]:text-foreground";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="m-0 px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wide text-subtle-foreground">{title}</p>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  );
}

/** `onNavigate` is only passed in the phone's sheet: it closes the sheet, and there the account rows are here. */
export function AppSidebar({ account, insights, onSignOut, onNavigate }: { account: Account | null; insights: Insights | null; onSignOut: () => void; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = activeItem(pathname);
  const recent = insights?.readiness.slice(0, 4) ?? [];
  const streak = insights?.stats.currentStreak ?? 0;

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex h-12 shrink-0 items-center justify-between px-4">
        <p className="m-0 text-[13px] font-semibold text-foreground">DevPrep</p>
        <span className="text-[11px] text-subtle-foreground">Early access</span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-2 pb-3">
        <Link href="/dashboard/ai-interview" onClick={onNavigate} className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
          <Plus /> New interview
        </Link>

        <nav aria-label="Main" className="flex flex-col gap-5">
          {NAV_GROUPS.map((group) => (
            <Section key={group.label} title={group.label}>
              {group.items.map((item) => (
                <Link key={item.href} href={item.href} onClick={onNavigate} aria-current={active?.href === item.href ? "page" : undefined} className={cn(ROW, active?.href === item.href && ROW_ON)}>
                  <item.icon />
                  <span className="truncate">{item.label}</span>
                </Link>
              ))}
            </Section>
          ))}
        </nav>

        {recent.length > 0 && (
          <Section title="Recent roles">
            {recent.map((r) => (
              <Link key={r.role} href={`/dashboard/ai-interview/${r.role}`} onClick={onNavigate} className={ROW}>
                <span className="flex size-4 shrink-0 items-center justify-center">
                  <span className="size-1.5 rounded-full" style={{ background: roleColor(r.role) }} />
                </span>
                <span className="truncate">{roleTitle(r.role)}</span>
                <span className="ml-auto text-[11px] tabular text-muted-foreground">{r.score}</span>
              </Link>
            ))}
          </Section>
        )}

        {onNavigate && account && (
          // On a phone the column of icons isn't there, so its buttons are here
          <div className="flex flex-col gap-0.5 border-t pt-3 md:hidden">
            <Link href={HOW} onClick={onNavigate} className={ROW}>
              <CircleHelp /> How it works
            </Link>
            <Link href={SETTINGS} onClick={onNavigate} className={cn(ROW, active?.href === SETTINGS && ROW_ON)}>
              <Settings /> Settings
            </Link>
            {account.signedIn ? (
              <button type="button" onClick={onSignOut} className={ROW}>
                <LogOut /> Sign out
              </button>
            ) : (
              <Link href={signInHref(pathname)} className={ROW}>
                <LogIn /> Sign in
              </Link>
            )}
          </div>
        )}
      </div>

      {account?.signedIn && (
        <div className="m-2 rounded-xl border bg-card p-3">
          <p className="m-0 flex items-center gap-1.5 text-[12px] font-medium text-foreground">
            <Flame className={cn("size-3.5", streak > 0 ? "text-warning" : "text-muted-foreground")} />
            {streak > 0 ? `${streak}-day streak` : "Start a streak"}
          </p>
          <div className="mt-2.5 flex gap-1" aria-hidden>
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i} className={cn("h-1 flex-1 rounded-full", i < Math.min(streak, 7) ? "bg-warning" : "bg-border-strong")} />
            ))}
          </div>
          <p className="m-0 mt-2.5 text-[11px] leading-[1.45] text-muted-foreground">{streak > 0 ? "Practise today to keep it going." : "One interview or coding problem a day builds it."}</p>
        </div>
      )}
    </div>
  );
}
```


### Sign-in pages

The four pages keep their logic. If one of them has changed in your project, keep everything above its `return` and take over only the part that draws the page.

**`components/auth/styles.ts`** (new)

```ts components/auth/styles.ts
/** Class strings for the pages around signing in. Everything here is a little larger than inside the app. */

const BUTTON = "inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[7px] border font-semibold tracking-[-0.01em]";

/** White metal: the main action. */
export const PRIMARY = `${BUTTON} h-[40px] w-full border-white/70 bg-[linear-gradient(180deg,#ffffff_0%,#f1f1f1_40%,#d2d2d2_100%)] px-[16px] text-[12px] text-[#161616] shadow-[0_2px_10px_rgba(0,0,0,0.55),inset_0_-1px_0_rgba(0,0,0,0.12)] transition-[filter] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:brightness-100`;

/** Dark with a 1px highlight on top: everything else. */
export const SECONDARY = `${BUTTON} h-[36px] border-[#2b2b2b] bg-[#1d1d1d] px-[14px] text-[11.5px] text-[#ededed] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors hover:bg-[#252525] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-[#1d1d1d]`;

/** A link inside a line of text. */
export const TEXT_LINK = "cursor-pointer text-[#e8e8e8] underline decoration-[#4a4a4a] underline-offset-[3px] transition-colors hover:text-white hover:decoration-[#8a8a8a]";

export const FIELD =
  "block h-[40px] w-full rounded-[7px] border border-[#2b2b2b] bg-[#141414] px-3 text-[14px] tracking-[-0.01em] text-[#ededed] shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-[#5f5f5f] focus:border-[#5b5b5f] focus:ring-[3px] focus:ring-white/[0.06] aria-[invalid=true]:border-[#6b3535]";

export const LABEL = "text-[12px] font-medium tracking-[-0.01em] text-[#bcbcbc]";

/** The line under a form ("New to DevPrep? Create an account"). */
export const FOOT = "m-0 mt-7 text-[13px] tracking-[-0.01em] text-[#8a8a8a]";
```

**`components/auth/AuthShell.tsx`**

```tsx components/auth/AuthShell.tsx was:9febdcc0ad
"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { MotionConfig, motion } from "motion/react";
import { Logo } from "@/components/brand/Logo";
import { AuthShowcase } from "./AuthShowcase";
import { SECONDARY } from "./styles";

/** The two halves of every page around signing in: the form on the left, the showcase on the right (wide screens). */
export function AuthShell({ title, sub, lead, other, children }: { title: string; sub?: string; lead?: ReactNode; other: { label: string; href: string }; children: ReactNode }) {
  return (
    <div data-theme="dark" data-app className="grid min-h-dvh bg-[#0f0f0f] font-sans text-[#ededed] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex min-h-dvh flex-col px-6 sm:px-10">
        <div className="flex h-[62px] shrink-0 items-center justify-between">
          <Logo />
          <Link href={other.href} className={SECONDARY}>
            {other.label}
          </Link>
        </div>

        <main className="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center py-14">
          <MotionConfig reducedMotion="user">
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
              <h1 className="m-0 text-[34px] font-medium leading-[40px] tracking-[-0.045em]">
                <span className="block text-white">{title}</span>
                {sub && <span className="block text-[#a9a9a9]">{sub}</span>}
              </h1>
              {lead && <p className="m-0 mt-[18px] text-[14.5px] leading-5 tracking-[-0.01em] text-[#bcbcbc]">{lead}</p>}
              <div className="mt-9">{children}</div>
            </motion.div>
          </MotionConfig>
        </main>

        <div className="flex shrink-0 items-center justify-between gap-4 pb-6 text-[11.5px] text-[#5f5f5f]">
          <span>Free during early access.</span>
          <Link href="/privacy" className="text-[#8a8a8a] transition-colors hover:text-white">
            Privacy
          </Link>
        </div>
      </div>
      <AuthShowcase />
    </div>
  );
}
```

**`components/auth/AuthShowcase.tsx`** (new)

```tsx components/auth/AuthShowcase.tsx
"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FileChartColumn, Flame, Mic, TrendingUp } from "lucide-react";
import { Sunrise } from "./Sunrise";

/** An example of what practising leaves behind (sample data, not the visitor's). */
const EVENTS = [
  { icon: Mic, title: "Zara asked a follow-up", meta: "Backend Engineer · Question 4", body: "“What happens to your orders when the queue goes down?”" },
  { icon: FileChartColumn, title: "Your report is ready", meta: "Backend Engineer · 82 out of 100", body: "Clear structure. Say more about the trade-offs." },
  { icon: Flame, title: "Five days in a row", meta: "Coding · today", body: "One more problem solved, with every test passing." },
  { icon: TrendingUp, title: "Nine points up", meta: "Since your first interview", body: "Communication improved the most." },
];

/** The right half: a feed over a dithered sunrise. Decoration only, so it's hidden from screen readers. */
export function AuthShowcase() {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(2);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setCount((c) => (c >= EVENTS.length ? 2 : c + 1)), 2600);
    return () => clearInterval(t);
  }, [reduce]);
  // With reduced motion the first two stay put (same as the server render, so nothing jumps).
  const visible = EVENTS.slice(0, count).reverse();

  return (
    <aside aria-hidden className="relative hidden overflow-hidden border-l border-[#191919] bg-[#0f0f0f] lg:block">
      <Sunrise className="absolute inset-x-0 bottom-0 h-[42%] w-full" />
      <div className="relative mx-auto flex h-full max-w-[440px] flex-col px-6 pt-[clamp(72px,11vh,128px)]">
        <p className="m-0 font-mono text-[11px] text-[#666]">After a week of practice</p>
        <p className="m-0 mt-4 text-[34px] font-medium leading-[40px] tracking-[-0.045em]">
          <span className="block text-white">Good morning.</span>
          <span className="block text-[#a9a9a9]">One more round today?</span>
        </p>
        <div className="mt-[44px] flex flex-col gap-2.5">
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((e) => (
              <motion.div
                key={e.title}
                layout
                initial={{ opacity: 0, y: -14, scale: 0.97, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className="rounded-[10px] border border-[#232323] bg-[#141414]/95 p-4 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)]"
              >
                <div className="flex items-start gap-3">
                  <span className="flex size-[28px] shrink-0 items-center justify-center rounded-full border border-[#333] text-[#e8e8e8]">
                    <e.icon className="size-[13px]" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <p className="m-0 text-[13px] font-medium tracking-[-0.01em] text-white">{e.title}</p>
                    <p className="m-0 mt-0.5 font-mono text-[10.5px] text-[#666]">{e.meta}</p>
                    <p className="m-0 mt-2 text-[13px] leading-[20px] text-[#a8a8a8]">{e.body}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </aside>
  );
}
```

**`components/auth/Sunrise.tsx`** (new)

```tsx components/auth/Sunrise.tsx
"use client";

import { useReducedMotion } from "motion/react";
import { useCanvasLoop } from "./useCanvasLoop";

/*
 * A sunrise in dithered dots: a sun coming up over a horizon, its light broken up by an
 * ordered (Bayer) threshold, with a column of glints on the water below. It rises once when the page
 * opens, then only the water moves. With reduced motion it is drawn already risen, and still.
 */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const LEVELS = 8;
const STYLES = Array.from({ length: LEVELS }, (_, k) => `rgba(255,255,255,${(0.22 + (0.7 * k) / (LEVELS - 1)).toFixed(3)})`);

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);

export function Sunrise({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const ref = useCanvasLoop((ctx, w, t) => {
    const h = ctx.canvas.clientHeight;
    if (!w || !h) return;
    const pitch = Math.max(5, Math.round(w / 110));
    const dot = pitch * 0.6;
    const horizon = Math.round(h * 0.58);
    const R = Math.min(w * 0.21, h * 0.44);
    const rise = reduce ? 1 : easeOut((t - 0.15) / 2.8);
    const time = reduce ? 0 : t;
    const cx = w / 2;
    const cy = horizon + R * (1.02 - 0.78 * rise);

    // Bucket dots by brightness so the fill colour changes only a few times a frame.
    const buckets: number[][] = Array.from({ length: LEVELS }, () => []);
    for (let j = 0, y = pitch / 2; y < h; j++, y += pitch) {
      for (let i = 0, x = pitch / 2; x < w; i++, x += pitch) {
        let v: number;
        if (y < horizon) {
          const d = Math.hypot(x - cx, y - cy) / R;
          const up = (horizon - y) / R; // height above the horizon, in sun radii
          if (d <= 1) {
            // brighter towards the top of the disc, thinner where it meets the haze at the horizon
            v = 0.42 + 0.5 * clamp(up * 1.6) + 0.08 * (1 - d);
          } else {
            // halo around the disc, and a low glow along the horizon
            const halo = 0.34 * Math.exp(-(d - 1) * 4.2);
            const glow = 0.2 * Math.exp(-up * 3.2) * Math.exp(-Math.pow((x - cx) / (w * 0.42), 2));
            v = (halo + glow) * (0.35 + 0.65 * rise);
          }
        } else {
          // the water: a column of glints under the sun that narrows towards the horizon
          const below = (y - horizon) / (h - horizon);
          const spread = R * (0.55 + below * 0.9);
          const dx = (x - cx) / spread;
          const column = Math.max(0, 1 - dx * dx);
          const ripple = 0.5 + 0.5 * Math.sin(j * 1.9 + time * 1.4 + Math.sin(i * 0.23 + j * 0.7 + time * 0.6) * 2.2);
          v = rise * column * (0.78 - 0.5 * below) * ripple;
        }
        if (v > BAYER[(j & 3) * 4 + (i & 3)]!) {
          const k = Math.min(LEVELS - 1, Math.floor(clamp(v) * LEVELS));
          buckets[k]!.push(x - dot / 2, y - dot / 2);
        }
      }
    }
    for (let k = 0; k < LEVELS; k++) {
      const b = buckets[k]!;
      if (!b.length) continue;
      ctx.fillStyle = STYLES[k]!;
      for (let n = 0; n < b.length; n += 2) ctx.fillRect(b[n]!, b[n + 1]!, dot, dot);
    }
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(0, horizon, w, 1);
  });
  return <canvas ref={ref} className={className} aria-hidden />;
}
```

**`components/auth/useCanvasLoop.ts`** (new)

```ts components/auth/useCanvasLoop.ts
"use client";

import { useEffect, useRef } from "react";

/**
 * A square canvas sized to its CSS box and the screen's pixel ratio, redrawn every frame while it is
 * on screen (once, for reduced motion). `draw` gets the context, the size in CSS pixels and seconds.
 */
export function useCanvasLoop(draw: (ctx: CanvasRenderingContext2D, size: number, t: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  useEffect(() => {
    drawRef.current = draw;
  });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let size = 0, raf = 0, visible = false;
    const start = performance.now();

    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = canvas.clientWidth;
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const frame = (now: number) => {
      raf = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawRef.current(ctx, size, still ? 1.2 : (now - start) / 1000);
      if (visible && !still) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    fit();
    const ro = new ResizeObserver(() => {
      fit();
      kick();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting);
      if (visible) kick();
    });
    io.observe(canvas);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return ref;
}
```

**`components/auth/AuthFields.tsx`**

```tsx components/auth/AuthFields.tsx was:e2491a45ba
"use client";

/** Form building blocks for the pages around signing in. */

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { AlertCircle, ArrowRight, CircleCheck, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { FIELD, LABEL, PRIMARY, SECONDARY } from "./styles";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  id: string;
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  /** On the right of the label, like "Forgot it?" */
  aside?: ReactNode;
  /** Inside the field, on the right */
  trailing?: ReactNode;
};

export function AuthField({ id, label, value, onChange, hint, error, aside, trailing, className, ...rest }: FieldProps) {
  const noteId = `${id}-note`;
  const note = error ?? hint;
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className={LABEL}>
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={note ? noteId : undefined} className={cn(FIELD, trailing && "pr-10", className)} {...rest} />
        {trailing}
      </div>
      {note && (
        <p id={noteId} className={cn("m-0", error ? "text-[12px] text-[#efa7a7]" : "font-mono text-[10.5px] text-[#666]")}>
          {note}
        </p>
      )}
    </div>
  );
}

/** Password with an eye to show it (stands in for a "confirm password" field). */
export function PasswordField(props: Omit<FieldProps, "type" | "trailing">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <AuthField
      {...props}
      type={shown ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-controls={props.id}
          className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center rounded-r-[7px] text-[#8a8a8a] transition-colors hover:text-[#ededed]"
        >
          <Icon className="size-4" strokeWidth={1.75} />
        </button>
      }
    />
  );
}

export function SubmitButton({ loading, label, loadingLabel }: { loading: boolean; label: string; loadingLabel: string }) {
  return (
    <button type="submit" disabled={loading} className={cn(PRIMARY, "mt-2")}>
      {loading ? (
        <>
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> {loadingLabel}
        </>
      ) : (
        <>
          {label} <ArrowRight className="size-3.5" aria-hidden />
        </>
      )}
    </button>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <p role="alert" className="m-0 mb-4 flex items-start gap-2 rounded-[7px] border border-[#3a2424] bg-[#1a1313] px-3 py-2.5 text-[12.5px] leading-[18px] text-[#efa7a7]">
      <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden />
      {message}
    </p>
  );
}

export function DoneBanner({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="m-0 mb-4 flex items-start gap-2 rounded-[7px] border border-[#22362a] bg-[#121a15] px-3 py-2.5 text-[12.5px] leading-[18px] text-[#a9dcbb]">
      <CircleCheck className="mt-px size-3.5 shrink-0" aria-hidden />
      {children}
    </p>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z" />
    </svg>
  );
}

/** "or" and the Google button, which can't be pressed until Google sign-in ships. */
export function GoogleComingSoon() {
  return (
    <>
      <div className="my-5 flex items-center gap-3 text-[11px] text-[#5f5f5f] before:h-px before:flex-1 before:bg-[#232323] after:h-px after:flex-1 after:bg-[#232323]">or</div>
      <button type="button" disabled className={cn(SECONDARY, "h-[40px] w-full gap-2.5 text-[12px]")}>
        <GoogleIcon />
        Continue with Google
        <span className="font-normal text-[#8a8a8a]">Coming soon</span>
      </button>
    </>
  );
}

/** Same-origin path from ?next= / ?returnUrl=, or the default dashboard. */
export function safeNext(params: { get(name: string): string | null } | null): string {
  const next = params?.get("next") || params?.get("returnUrl");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

/** Status and server message from an axios error; `network` means no response came back. */
export function readAxiosError(err: unknown): { status?: number; message?: string; network: boolean } {
  const e = err as { response?: { status?: number; data?: { message?: string } }; request?: unknown };
  if (e.response) return { status: e.response.status, message: e.response.data?.message, network: false };
  return { network: Boolean(e.request) };
}
```

**`app/auth/signin/page.tsx`**

```tsx app/auth/signin/page.tsx was:39ddadd85d
"use client";

/**
 * Sign in. Email + password against /api/auth/signin; stores the token and username
 * in localStorage and returns to ?next= (same-origin paths only) or the dashboard.
 */

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthField, ErrorBanner, GoogleComingSoon, PasswordField, SubmitButton, readAxiosError, safeNext } from "@/components/auth/AuthFields";
import { FOOT, TEXT_LINK } from "@/components/auth/styles";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// One message for unknown email and wrong password, so the form doesn't reveal which
// addresses have accounts.
const BAD_CREDENTIALS = "Email or password is incorrect.";

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address.";
    // No length rule here: older accounts may have shorter passwords than sign-up now requires.
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setServerError("");
    setLoading(true);
    try {
      const res = await api.post("/api/auth/signin", { email: email.trim(), password });
      if (res.data?.success) {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("username", res.data.username ?? "");
        router.push(safeNext(searchParams));
        return;
      }
      setServerError(BAD_CREDENTIALS);
    } catch (err) {
      const { status, network } = readAxiosError(err);
      if (network) setServerError("Can't reach the server. Check your connection and try again.");
      else if (status && status >= 500) setServerError("Something went wrong on our side. Please try again.");
      else if (status === 429) setServerError(readAxiosError(err).message ?? "Too many attempts. Please wait a few minutes and try again.");
      else setServerError(BAD_CREDENTIALS);
    }
    setLoading(false);
  };

  const signUp = searchParams.get("next") ? `/auth/signup?next=${encodeURIComponent(safeNext(searchParams))}` : "/auth/signup";
  const forgot = email.trim() ? `/auth/forgot-password?email=${encodeURIComponent(email.trim())}` : "/auth/forgot-password";
  return (
    <AuthShell title="Welcome back." sub="Ready when you are." lead="Zara and all 24 interview roles are waiting." other={{ label: "Sign up", href: signUp }}>
      {serverError && <ErrorBanner message={serverError} />}

      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <AuthField id="signin-email" label="Email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} error={errors.email} required />
        <PasswordField
          id="signin-password"
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          error={errors.password}
          required
          aside={
            <Link href={forgot} className="text-[12px] text-[#8a8a8a] transition-colors hover:text-white">
              Forgot it?
            </Link>
          }
        />
        <SubmitButton loading={loading} label="Sign in" loadingLabel="Signing in…" />
      </form>

      <GoogleComingSoon />

      <p className={FOOT}>
        New to DevPrep?{" "}
        <Link href={signUp} className={TEXT_LINK}>
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#0f0f0f]" />}>
      <SignInForm />
    </Suspense>
  );
}
```

**`app/auth/signup/page.tsx`**

```tsx app/auth/signup/page.tsx was:eac8c9a403
"use client";

/**
 * Sign up. Name + email + password against /api/auth/signup (rules mirror the
 * backend's signupSchema: name 3–20 characters, valid email; we ask for 8+ character
 * passwords). Stores the token and username in localStorage, then goes to ?next= or
 * the dashboard.
 */

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { ROLES } from "@/data/roles";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthField, ErrorBanner, GoogleComingSoon, PasswordField, SubmitButton, readAxiosError, safeNext } from "@/components/auth/AuthFields";
import { FOOT, TEXT_LINK } from "@/components/auth/styles";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next: typeof errors = {};
    const n = name.trim().length;
    if (n < 3 || n > 20) next.name = "Use 3–20 characters.";
    if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address.";
    if (password.length < 8) next.password = "Use at least 8 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setServerError("");
    setLoading(true);
    try {
      const res = await api.post("/api/auth/signup", { username: name.trim(), email: email.trim(), password });
      if (res.data?.success) {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("username", res.data.username ?? "");
        router.push(safeNext(searchParams));
        return;
      }
      setServerError(res.data?.message || "Sign up failed. Please try again.");
    } catch (err) {
      const { status, message, network } = readAxiosError(err);
      if (network) setServerError("Can't reach the server. Check your connection and try again.");
      else if (status === 400 && message) setServerError(`${message}. Try signing in instead.`);
      else if (status === 411) setServerError("Check your details: name 3–20 characters, a valid email and an 8+ character password.");
      else setServerError("Something went wrong on our side. Please try again.");
    }
    setLoading(false);
  };

  const signIn = searchParams.get("next") ? `/auth/signin?next=${encodeURIComponent(safeNext(searchParams))}` : "/auth/signin";
  return (
    <AuthShell title="Create your account." sub="It takes a minute." lead={`Free during early access. Pick one of ${ROLES.length} roles, talk to Zara and get a report.`} other={{ label: "Sign in", href: signIn }}>
      {serverError && <ErrorBanner message={serverError} />}

      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <AuthField id="signup-name" label="Name" autoComplete="name" maxLength={20} hint="3–20 characters" value={name} onChange={setName} error={errors.name} required />
        <AuthField id="signup-email" label="Email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} error={errors.email} required />
        <PasswordField id="signup-password" label="Password" autoComplete="new-password" minLength={8} hint="At least 8 characters" value={password} onChange={setPassword} error={errors.password} required />
        <SubmitButton loading={loading} label="Create account" loadingLabel="Creating account…" />
      </form>

      <p className="m-0 mt-4 text-[12px] leading-[18px] text-[#8a8a8a]">
        By creating an account you agree to our{" "}
        <Link href="/privacy" className={TEXT_LINK}>
          Privacy Policy
        </Link>
        .
      </p>

      <GoogleComingSoon />

      <p className={FOOT}>
        Already have an account?{" "}
        <Link href={signIn} className={TEXT_LINK}>
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#0f0f0f]" />}>
      <SignUpForm />
    </Suspense>
  );
}
```

**`app/auth/forgot-password/page.tsx`**

```tsx app/auth/forgot-password/page.tsx was:11ae23bb3b
"use client";

/**
 * Forgot password: asks for the account's email and sends a one-time reset link
 * (/api/auth/forgot-password). The answer is the same whether or not the email has an
 * account.
 */

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthField, ErrorBanner, SubmitButton, readAxiosError } from "@/components/auth/AuthFields";
import { FOOT, TEXT_LINK } from "@/components/auth/styles";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ForgotForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [error, setError] = useState("");
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email address.");
    setError("");
    setServerError("");
    setLoading(true);
    try {
      await api.post("/api/auth/forgot-password", { email: email.trim() });
      setSent(true);
    } catch (err) {
      const { status, message, network } = readAxiosError(err);
      if (network) setServerError("Can't reach the server. Check your connection and try again.");
      else setServerError(status === 429 || status === 400 ? (message ?? "Please try again.") : "Something went wrong on our side. Please try again.");
    }
    setLoading(false);
  };

  const other = { label: "Sign in", href: "/auth/signin" };
  if (sent)
    return (
      <AuthShell title="Check your email." sub="A link is on its way." other={other}>
        <p role="status" className="m-0 text-[14.5px] leading-[22px] text-[#bcbcbc]">
          If <span className="text-white">{email.trim()}</span> has a DevPrep account, you&rsquo;ll get a link that works for one hour. Check spam if it doesn&rsquo;t arrive in a few minutes.
        </p>
        <p className={FOOT}>
          <button type="button" onClick={() => setSent(false)} className={TEXT_LINK}>
            Use another email
          </button>
        </p>
      </AuthShell>
    );
  return (
    <AuthShell title="Forgot your password?" sub="We'll send you a link." lead="Enter the email you signed up with." other={other}>
      {serverError && <ErrorBanner message={serverError} />}
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <AuthField id="forgot-email" label="Email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} error={error} required />
        <SubmitButton loading={loading} label="Send the link" loadingLabel="Sending…" />
      </form>
      <p className={FOOT}>
        Remembered it?{" "}
        <Link href="/auth/signin" className={TEXT_LINK}>
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#0f0f0f]" />}>
      <ForgotForm />
    </Suspense>
  );
}
```

**`app/auth/reset-password/page.tsx`**

```tsx app/auth/reset-password/page.tsx was:fc48ff2b1e
"use client";

/**
 * Reset password: the page the emailed link opens (?token=). Sets a new password with
 * /api/auth/reset-password, then sends the user to sign in.
 */

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { AuthShell } from "@/components/auth/AuthShell";
import { DoneBanner, ErrorBanner, PasswordField, SubmitButton, readAxiosError } from "@/components/auth/AuthFields";
import { FOOT, PRIMARY, TEXT_LINK } from "@/components/auth/styles";

const MIN = 8;
function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (password.length < MIN) next.password = `Use at least ${MIN} characters.`;
    if (confirm !== password) next.confirm = "The passwords don't match.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setServerError("");
    setLoading(true);
    try {
      await api.post("/api/auth/reset-password", { token, password });
      setDone(true);
    } catch (err) {
      const { status, message, network } = readAxiosError(err);
      if (network) setServerError("Can't reach the server. Check your connection and try again.");
      else if (status && status < 500) setServerError(message ?? "This reset link isn't valid.");
      else setServerError("Something went wrong on our side. Please try again.");
    }
    setLoading(false);
  };

  const other = { label: "Sign in", href: "/auth/signin" };
  const newLink = (
    <Link href="/auth/forgot-password" className={TEXT_LINK}>
      Send a new reset link
    </Link>
  );
  if (!token)
    return (
      <AuthShell title="This link isn't complete." sub="Open it from the email." lead="This page needs the full link from the reset email. Open it again from there, or ask for a new one." other={other}>
        {newLink}
      </AuthShell>
    );
  if (done)
    return (
      <AuthShell title="All set." sub="Sign in to go on." other={other}>
        <DoneBanner>Your password is changed. Sign in with the new one.</DoneBanner>
        <Link href="/auth/signin" className={PRIMARY}>
          Sign in
        </Link>
      </AuthShell>
    );
  return (
    <AuthShell title="Choose a new password." sub="Then you're back in." lead="You'll use it the next time you sign in." other={other}>
      {serverError && <ErrorBanner message={serverError} />}
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <PasswordField id="reset-password" label="New password" autoComplete="new-password" minLength={MIN} hint={`At least ${MIN} characters`} value={password} onChange={setPassword} error={errors.password} required />
        <PasswordField id="reset-confirm" label="The same password again" autoComplete="new-password" value={confirm} onChange={setConfirm} error={errors.confirm} required />
        <SubmitButton loading={loading} label="Change password" loadingLabel="Changing…" />
      </form>
      {serverError && <p className={FOOT}>{newLink}</p>}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#0f0f0f]" />}>
      <ResetForm />
    </Suspense>
  );
}
```


### Interview room background

**`components/interviews/SpaceBackdrop.tsx`**

```tsx components/interviews/SpaceBackdrop.tsx was:4a7fe4084d
/**
 * What is behind the interview. `fixed` is the live room: plain and dark, so nothing moves while you talk.
 * Otherwise it's a page around it (mic check, finished), with soft dots that fade in towards the bottom.
 */
export function SpaceBackdrop({ fixed = true }: { fixed?: boolean }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none ${fixed ? "fixed" : "absolute"} inset-0 -z-10 overflow-hidden bg-background`}>
      {!fixed && <div className="dot-grid absolute inset-x-0 bottom-0 h-2/3 [mask-image:linear-gradient(to_bottom,transparent,#000)]" />}
    </div>
  );
}
```


### Last edits

What the automatic step can't do, one file after another.

```diff design/last-edits.patch
diff --git a/apps/frontend/app/dashboard/ai-interview/[role]/session/page.tsx b/apps/frontend/app/dashboard/ai-interview/[role]/session/page.tsx
index 96d6782..2625ed9 100644
--- a/apps/frontend/app/dashboard/ai-interview/[role]/session/page.tsx
+++ b/apps/frontend/app/dashboard/ai-interview/[role]/session/page.tsx
@@ -7,14 +7,13 @@ import { Camera, CameraOff, Check, ChevronDown, CircleAlert, Clock3, Mic, MicOff
 import type { RoleData } from "../../data";
 import { useRealtimeVoice, type TurnData } from "@/hooks/useRealtimeVoice";
 import Link from "next/link";
-import { serif } from "@/lib/fonts";
 import { getSession, levelLabel, resumeHref, roleTitle } from "@/lib/interview/report";
 import { ApiError, signInHref } from "@/lib/api";
 import { ROLES, roleSlug } from "@/data/roles";
 import { SpaceBackdrop } from "@/components/interviews/SpaceBackdrop";
 import { Alert, AlertDescription } from "@/components/ui/alert";
 import { Avatar, AvatarFallback } from "@/components/ui/avatar";
-import { Button } from "@/components/ui/button";
+import { Button, buttonVariants } from "@/components/ui/button";
 import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
 import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
 import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
@@ -469,23 +468,22 @@ export default function InterviewSessionPage() {
     else router.push(`/dashboard/ai-interview/${slug}`);
   };
 
-  const mono = { fontFamily: "var(--font-jbmono), ui-monospace, monospace" } as const;
   const levelText = data?.level ? levelLabel(data.level) : null;
   const rolePage = `/dashboard/ai-interview/${slug}`;
 
   if (loadError) {
     return (
-      <div className="relative isolate flex min-h-dvh items-center justify-center font-sans text-foreground">
+      <div data-theme="dark" data-app className="relative isolate flex min-h-dvh items-center justify-center font-sans text-foreground">
         <SpaceBackdrop />
         <div className="flex max-w-[420px] flex-col items-center gap-4 px-6 text-center" role="alert">
           <CircleAlert className="size-7 text-muted-foreground" aria-hidden="true" />
           <p className="m-0 text-[17px] font-medium tracking-[-0.02em]">We couldn&rsquo;t open this interview</p>
           <p className="m-0 text-[14px] leading-[1.55] text-muted-foreground">{loadError}</p>
           <div className="mt-2 flex flex-wrap justify-center gap-2.5">
-            <Link href={rolePage} className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-[13.5px] font-semibold text-primary-foreground transition-colors hover:bg-primary">
+            <Link href={rolePage} className={buttonVariants({ size: "lg" })}>
               Start a new interview
             </Link>
-            <Link href="/dashboard/reports" className="inline-flex h-11 items-center rounded-full px-5 text-[13.5px] font-semibold ring-1 ring-inset ring-border-strong transition-shadow hover:ring-1 hover:ring-inset hover:ring-border-strong">
+            <Link href="/dashboard/reports" className={buttonVariants({ variant: "outline", size: "lg" })}>
               Your interviews
             </Link>
           </div>
@@ -496,7 +494,7 @@ export default function InterviewSessionPage() {
 
   if (!data) {
     return (
-      <div className="relative isolate flex min-h-dvh items-center justify-center font-sans text-foreground">
+      <div data-theme="dark" data-app className="relative isolate flex min-h-dvh items-center justify-center font-sans text-foreground">
         <SpaceBackdrop />
         <div className="flex flex-col items-center gap-4 px-6 text-center" role="status">
           <ZaraAvatar speaking />
@@ -531,13 +529,9 @@ export default function InterviewSessionPage() {
               <Check size={14} aria-hidden="true" /> Allowed
             </span>
           ) : (
-            <button
-              type="button"
-              onClick={() => requestPermission(kind)}
-              className="h-[34px] cursor-pointer rounded-[9px] px-3.5 text-[13px] ring-1 ring-inset ring-border-strong transition-shadow hover:ring-1 hover:ring-inset hover:ring-border-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-foreground"
-            >
+            <Button variant="outline" onClick={() => requestPermission(kind)}>
               {state === "blocked" ? "Try again" : `Allow ${kind}`}
-            </button>
+            </Button>
           )}
           {state === "blocked" && message ? (
             <p role="alert" className="col-start-2 col-end-4 m-0 text-[12.5px] text-destructive">
@@ -549,7 +543,7 @@ export default function InterviewSessionPage() {
     };
 
     return (
-      <div className="relative isolate min-h-dvh font-sans text-foreground antialiased selection:bg-brand/30">
+      <div data-theme="dark" data-app className="relative isolate min-h-dvh font-sans text-foreground">
         <SpaceBackdrop fixed={false} />
         <header className="mx-auto flex max-w-[1444px] items-center justify-between px-5 pt-7 sm:px-8">
           <Logo />
@@ -565,12 +559,12 @@ export default function InterviewSessionPage() {
               <span>~{data.duration} min</span>
               {levelText && <span>{levelText}</span>}
             </p>
-            <h1 className="m-0 mt-3 text-[36px] font-medium leading-[1.05] tracking-[-0.05em] sm:text-[46px]">
+            <h1 className="m-0 mt-3 text-[34px] font-medium leading-[40px] tracking-[-0.045em]">
               {resumedAt !== null ? "Ready to pick up" : "Ready for your"}
               <br />
-              <em className={`${serif.className} font-normal tracking-normal`} style={{ fontStyle: "italic" }}>
+              <span className="text-[#a9a9a9]">
                 {resumedAt !== null ? "where you left off?" : "interview?"}
-              </em>
+              </span>
             </h1>
             <p className="m-0 mt-4 max-w-[440px] text-[15.5px] leading-[1.55] text-muted-foreground">
               {resumedAt !== null
@@ -587,15 +581,9 @@ export default function InterviewSessionPage() {
                 {row("camera", "02", "Camera", "Optional. Never recorded or sent.")}
               </ul>
             </div>
-            <button
-              type="button"
-              disabled={!micReady}
-              onClick={handleStartInterview}
-              className="mt-6 flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary text-[14px] font-bold uppercase tracking-[0.04em] text-primary-foreground transition-colors hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:cursor-not-allowed disabled:bg-accent disabled:text-subtle-foreground"
-              style={mono}
-            >
-              <Mic size={16} aria-hidden="true" /> {resumedAt !== null ? "Resume interview" : "Start interview"}
-            </button>
+            <Button size="lg" className="mt-6 w-full" disabled={!micReady} onClick={handleStartInterview}>
+              <Mic /> {resumedAt !== null ? "Resume interview" : "Start interview"}
+            </Button>
             <p aria-live="polite" className="m-0 mt-2.5 text-center text-[12.5px] text-muted-foreground">
               {hint}
             </p>
@@ -647,7 +635,7 @@ export default function InterviewSessionPage() {
   if (phase === "done") {
     const asked = data.questions.length;
     return (
-      <div className="relative isolate min-h-dvh font-sans text-foreground antialiased selection:bg-brand/30">
+      <div data-theme="dark" data-app className="relative isolate min-h-dvh font-sans text-foreground">
         <SpaceBackdrop fixed={false} />
         <header className="mx-auto flex max-w-[1444px] items-center justify-between px-5 pt-7 sm:px-8">
           <Logo />
@@ -661,11 +649,11 @@ export default function InterviewSessionPage() {
             {levelText && <span>{levelText}</span>}
             <span>Today</span>
           </p>
-          <h1 className="m-0 mt-3 text-[36px] font-medium leading-[1.05] tracking-[-0.05em] sm:text-[48px]">
+          <h1 className="m-0 mt-3 text-[34px] font-medium leading-[40px] tracking-[-0.045em]">
             Interview{" "}
-            <em className={`${serif.className} font-normal tracking-normal`} style={{ fontStyle: "italic" }}>
+            <span className="text-[#a9a9a9]">
               complete.
-            </em>
+            </span>
           </h1>
           <p className="m-0 mt-4 max-w-[520px] text-[15.5px] leading-[1.55] text-muted-foreground">Open your report for a score on every answer, what was missing, and a stronger version you can retry.</p>
           <dl className="m-0 mt-9 grid grid-cols-3 border-y border-border">
@@ -695,15 +683,13 @@ export default function InterviewSessionPage() {
           <div className="mt-8 flex flex-wrap items-center gap-2.5">
             <Link
               href={data.sessionId ? `/dashboard/reports/${data.sessionId}` : "/dashboard/reports"}
-              className="inline-flex h-12 items-center rounded-full bg-primary px-6 text-[14px] font-bold uppercase tracking-[0.04em] text-primary-foreground transition-colors hover:bg-primary"
-              style={mono}
+              className={buttonVariants({ size: "lg" })}
             >
               View your report →
             </Link>
             <Link
               href={rolePage}
-              className="inline-flex h-12 items-center rounded-full px-6 text-[14px] font-bold uppercase tracking-[0.04em] text-foreground ring-1 ring-inset ring-border-strong transition-shadow hover:ring-1 hover:ring-inset hover:ring-border-strong"
-              style={mono}
+              className={buttonVariants({ variant: "outline", size: "lg" })}
             >
               Start a new interview
             </Link>
@@ -734,7 +720,7 @@ export default function InterviewSessionPage() {
 
   return (
     <TooltipProvider>
-      <div className="relative isolate h-[100dvh] overflow-hidden font-sans text-foreground antialiased selection:bg-brand/30" data-theme="dark">
+      <div data-theme="dark" data-app className="relative isolate h-[100dvh] overflow-hidden font-sans text-foreground">
         <SpaceBackdrop />
 
         {/* The desktop layout is drawn at the reference size (1855×848) and zoomed to fit the window,
@@ -875,7 +861,7 @@ export default function InterviewSessionPage() {
                 )}
                 {userIsSpeaking && !transcript && (
                   <div className="flex justify-end">
-                    <div className="flex items-center gap-1.5 rounded-[16px] bg-brand px-5 py-4" aria-label="You are speaking">
+                    <div className="flex items-center gap-1.5 rounded-[16px] bg-accent px-5 py-4" aria-label="You are speaking">
                       {[0, 1, 2].map((dot) => (
                         <motion.span
                           key={dot}
@@ -902,7 +888,7 @@ export default function InterviewSessionPage() {
               </div>
 
               {(error || realtimeError) && (
-                <Alert variant="destructive" className="mb-3 flex-shrink-0 rounded-[12px] border-[rgba(248,113,113,0.25)] bg-[rgba(248,113,113,0.08)] py-3 text-[13px]">
+                <Alert variant="destructive" className="mb-3 shrink-0">
                   <CircleAlert />
                   <AlertDescription className="text-destructive">{error || realtimeError}</AlertDescription>
                 </Alert>
@@ -910,12 +896,12 @@ export default function InterviewSessionPage() {
 
               {/* ── CONTROLS ── */}
               <div className="flex flex-shrink-0 justify-end gap-3.5 pb-6 pt-2 sm:gap-4" style={stage ? { paddingBottom: stage.pad } : undefined}>
-                <Button onClick={endInterview} className={`${PILL} bg-primary text-primary-foreground hover:bg-primary active:scale-[0.97]`} style={mono}>
+                <Button onClick={endInterview} className={PILL}>
                   End interview
                 </Button>
                 <Popover open={helpOpen} onOpenChange={setHelpOpen}>
                   <PopoverTrigger asChild>
-                    <Button variant="outline" className={`${PILL} border-border-strong bg-background/60 text-foreground hover:border-border-strong hover:bg-background/60`} style={mono}>
+                    <Button variant="outline" className={PILL}>
                       Having problem
                     </Button>
                   </PopoverTrigger>
@@ -943,7 +929,8 @@ export default function InterviewSessionPage() {
 /** Reference frame the desktop interview layout is designed at. */
 const STAGE_W = 1855;
 const STAGE_H = 848;
-const PILL = "h-12 flex-1 rounded-full px-7 text-[13px] font-bold uppercase tracking-[0.04em] sm:flex-none sm:text-[14px]";
+/** A little larger than elsewhere, because this layout is drawn at 1855px and made smaller. */
+const PILL = "h-12 flex-1 px-6 text-[15px] sm:flex-none";
 
 const LOGO_PATH =
   "M440 142H814A338.5 338.5 0 0 1 814 819H632Q597 819 597 784V672H814A190.5 190.5 0 0 0 814 291H452Q415 291 415 254V167Q415 142 440 142ZM440 502H557Q597 502 597 542V672H452Q415 672 415 635V527Q415 502 440 502Z";
@@ -962,7 +949,7 @@ function Logo() {
 function ZaraAvatar({ speaking = false }: { speaking?: boolean }) {
   return (
     <motion.div
-      animate={speaking ? { boxShadow: ["0 0 0 0 rgba(77,124,255,0)", "0 0 0 6px rgba(77,124,255,0.25)", "0 0 0 0 rgba(77,124,255,0)"] } : { boxShadow: "0 0 0 0 rgba(77,124,255,0)" }}
+      animate={speaking ? { boxShadow: ["0 0 0 0 rgba(255,255,255,0)", "0 0 0 6px rgba(255,255,255,0.25)", "0 0 0 0 rgba(255,255,255,0)"] } : { boxShadow: "0 0 0 0 rgba(255,255,255,0)" }}
       transition={{ repeat: speaking ? Infinity : 0, duration: 1.6 }}
       className="shrink-0 rounded-full motion-reduce:!shadow-none"
     >
diff --git a/apps/frontend/components/interviews/RoleBrief.tsx b/apps/frontend/components/interviews/RoleBrief.tsx
index 06ec89b..74a6ee0 100644
--- a/apps/frontend/components/interviews/RoleBrief.tsx
+++ b/apps/frontend/components/interviews/RoleBrief.tsx
@@ -10,9 +10,10 @@ import { useEffect, useState, type ReactNode } from "react";
 import Link from "next/link";
 import { useRouter } from "next/navigation";
 import { motion } from "motion/react";
-import { ArrowUpRight, Clock3, FileChartColumn, Headphones, ListChecks, Loader2, Mic, MessagesSquare } from "lucide-react";
+import { ArrowUpRight, Clock3, FileChartColumn, Headphones, ListChecks, Mic, MessagesSquare } from "lucide-react";
 import api from "@/lib/api";
 import { AppPage } from "@/components/app/AppPage";
+import { Button } from "@/components/ui/button";
 import { Chip, Ring, scoreColor } from "@/components/app/kit";
 import { ROLES, ROLE_CATEGORIES, roleSlug } from "@/data/roles";
 import { ROLE_STUDY_QUESTIONS } from "@/data/roleQuestions";
@@ -172,7 +173,7 @@ export function RoleBrief({ slug }: { slug: string }) {
                 <Headphones className="size-3" /> Voice
               </div>
             </div>
-            <h1 className="m-0 mt-4 text-[28px] font-medium leading-[1.05] tracking-[-0.04em] text-foreground sm:text-[46px]">{role.title}</h1>
+            <h1 className="m-0 mt-4 text-[28px] font-medium leading-[34px] tracking-[-0.04em] text-foreground">{role.title}</h1>
             <div className="mt-4 flex flex-wrap gap-1.5">
               {role.skills.map((s) => (
                 <span key={s} className="rounded-lg border border-border bg-muted/40 px-2.5 py-1 text-[12px] text-secondary-foreground">
@@ -203,7 +204,7 @@ export function RoleBrief({ slug }: { slug: string }) {
         {/* ── content ── */}
         <div className="grid min-w-0 content-start gap-6">
           <Block title="How it runs" mode={mode}>
-            <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-3">
+            <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
               {STEPS.map((s, i) => (
                 <li key={s.title} className="relative rounded-xl border border-border bg-muted/40 p-4">
                   <div className="flex items-center justify-between">
@@ -345,22 +346,9 @@ export function RoleBrief({ slug }: { slug: string }) {
                 {error}
               </p>
             )}
-            <button
-              type="button"
-              onClick={start}
-              disabled={starting}
-              className="mt-4 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary text-[14px] font-medium tracking-[-0.01em] text-primary-foreground transition-[background-color,transform] duration-200 hover:bg-primary/90 active:scale-[0.985] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:bg-primary/90"
-            >
-              {starting ? (
-                <>
-                  <Loader2 className="size-4 animate-spin motion-reduce:animate-none" /> Starting…
-                </>
-              ) : (
-                <>
-                  <Mic className="size-4" /> Start interview
-                </>
-              )}
-            </button>
+            <Button size="lg" className="mt-4 w-full" onClick={start} loading={starting}>
+              {starting ? "Starting…" : "Start interview"}
+            </Button>
             <p className="m-0 mt-2.5 text-center text-[12px] text-muted-foreground">You&rsquo;ll check your mic before Zara starts.</p>
           </div>
         </motion.aside>
diff --git a/apps/frontend/components/interviews/RoleCatalog.tsx b/apps/frontend/components/interviews/RoleCatalog.tsx
index 9ea3c01..982f3f2 100644
--- a/apps/frontend/components/interviews/RoleCatalog.tsx
+++ b/apps/frontend/components/interviews/RoleCatalog.tsx
@@ -109,7 +109,7 @@ export function RoleCatalog() {
           <Ring value={latest.overallScore!} size={48} stroke={4} color={scoreColor(latest.overallScore!)}>
             {latest.overallScore}
           </Ring>
-          <div className="relative min-w-0 flex-1">
+          <div className="relative min-w-0 flex-1 basis-44">
             <div className="text-[12px] font-medium text-muted-foreground">Pick up where you left off</div>
             <div className="mt-0.5 truncate text-[14px] font-medium tracking-[-0.01em] text-foreground">{latestTitle}</div>
             <div className="text-[12px] text-muted-foreground">
@@ -130,7 +130,7 @@ export function RoleCatalog() {
       )}
 
       {/* ── toolbar ── */}
-      <div className="sticky top-14 z-20 -mx-1 mb-5 flex flex-col gap-3 rounded-xl bg-background/80 px-1 py-2 backdrop-blur-xl md:flex-row md:items-center">
+      <div className="sticky top-0 z-20 -mx-1 mb-5 flex flex-col gap-3 rounded-xl bg-background/80 px-1 py-2 backdrop-blur-xl md:flex-row md:items-center">
         <div className="relative md:w-[320px]">
           <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
           <Input
diff --git a/apps/frontend/components/overview/OverviewView.tsx b/apps/frontend/components/overview/OverviewView.tsx
index 6837a5f..d33970e 100644
--- a/apps/frontend/components/overview/OverviewView.tsx
+++ b/apps/frontend/components/overview/OverviewView.tsx
@@ -289,7 +289,6 @@ function Welcome({ name }: { name: string }) {
       transition={{ duration: 0.6, ease }}
       className="relative overflow-hidden rounded-xl border border-border bg-card p-5 sm:p-6"
     >
-      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full bg-accent blur-3xl" />
       <div className="relative flex flex-wrap items-start justify-between gap-4">
         <div className="min-w-0 max-w-[560px]">
           <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] font-medium text-secondary-foreground">
diff --git a/apps/frontend/components/overview/ProfilePanel.tsx b/apps/frontend/components/overview/ProfilePanel.tsx
index 263a43b..06fd4c0 100644
--- a/apps/frontend/components/overview/ProfilePanel.tsx
+++ b/apps/frontend/components/overview/ProfilePanel.tsx
@@ -8,6 +8,7 @@
 import Link from "next/link";
 import { motion } from "motion/react";
 import { ArrowRight, FileChartColumn, FileText, Mic, Sparkles } from "lucide-react";
+import { StatusPill } from "@/components/app/blocks";
 import { Avatar, AvatarFallback } from "@/components/ui/avatar";
 import { Button } from "@/components/ui/button";
 import type { Account } from "@/hooks/useAccount";
@@ -24,7 +25,7 @@ export function ProfilePanel({ account, insights }: { account: Account | null; i
   const weakest = rubric ? weakestSkill(rubric) : null;
 
   return (
-    <div className="grid content-start gap-3 xl:sticky xl:top-[72px] xl:self-start">
+    <div className="grid content-start gap-3 xl:sticky xl:top-6 xl:self-start">
       <motion.section
         initial={{ opacity: 0, y: 10 }}
         animate={{ opacity: 1, y: 0 }}
@@ -39,9 +40,7 @@ export function ProfilePanel({ account, insights }: { account: Account | null; i
           </Avatar>
           <div className="mt-3 flex items-center gap-2">
             <h2 className="m-0 truncate text-[18px] font-medium tracking-[-0.04em] text-foreground">{account?.name || "Your profile"}</h2>
-            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-1.5 py-0.5 text-[11px] font-medium text-success">
-              <span className="size-1.5 rounded-full bg-success" /> Active
-            </span>
+            <StatusPill tone="ok">Active</StatusPill>
           </div>
           <p className="m-0 mt-0.5 text-[12px] text-muted-foreground">Free · Early access</p>
 
diff --git a/apps/frontend/components/overview/RecentInterviews.tsx b/apps/frontend/components/overview/RecentInterviews.tsx
index bca04bf..5a6498a 100644
--- a/apps/frontend/components/overview/RecentInterviews.tsx
+++ b/apps/frontend/components/overview/RecentInterviews.tsx
@@ -14,7 +14,7 @@ type Filter = "all" | "scored" | "open";
 
 function status(s: SessionSummary) {
   if (s.overallScore !== null) return { label: "Scored", dot: "bg-success", text: "text-success" };
-  if (s.status === "completed") return { label: "Not scored yet", dot: "bg-brand", text: "text-info" };
+  if (s.status === "completed") return { label: "Not scored yet", dot: "bg-info", text: "text-info" };
   return { label: "In progress", dot: "bg-warning", text: "text-warning" };
 }
 
diff --git a/apps/frontend/components/report/HistoryView.tsx b/apps/frontend/components/report/HistoryView.tsx
index 1f7fbf1..837439c 100644
--- a/apps/frontend/components/report/HistoryView.tsx
+++ b/apps/frontend/components/report/HistoryView.tsx
@@ -132,8 +132,8 @@ export function HistoryView() {
                   aria-pressed={role === r}
                   onClick={() => setRole(r)}
                   className={cn(
-                    "inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 text-[13px] font-medium transition-colors",
-                    role === r ? "bg-primary text-primary-foreground" : "border border-border bg-muted/40 text-muted-foreground hover:text-foreground",
+                    "inline-flex h-7 shrink-0 cursor-pointer items-center gap-2 rounded-md px-2.5 text-xs font-medium transition-colors",
+                    role === r ? "border border-foreground/40 bg-accent text-foreground" : "border border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground",
                   )}
                 >
                   {r !== "all" && <span className="size-1.5 rounded-full" style={{ background: roleColor(r) }} />}
diff --git a/apps/frontend/components/report/ReportView.tsx b/apps/frontend/components/report/ReportView.tsx
index 9e18922..81b5d23 100644
--- a/apps/frontend/components/report/ReportView.tsx
+++ b/apps/frontend/components/report/ReportView.tsx
@@ -228,7 +228,7 @@ function Report({ session, reduce, onAttempt }: { session: SessionDetail; reduce
               </span>
             ))}
           </div>
-          <h1 className="m-0 mt-4 text-[30px] font-medium leading-[1.1] tracking-[-0.04em] sm:text-[38px]">
+          <h1 className="m-0 mt-4 text-[28px] font-medium leading-[34px] tracking-[-0.04em]">
             Interview report
           </h1>
           {report.summary ? <p className="m-0 mt-3 max-w-[560px] text-[14px] leading-[1.6] text-muted-foreground">{report.summary}</p> : null}
diff --git a/apps/frontend/components/report/ui.tsx b/apps/frontend/components/report/ui.tsx
index 6765dbe..9e3f3bf 100644
--- a/apps/frontend/components/report/ui.tsx
+++ b/apps/frontend/components/report/ui.tsx
@@ -7,6 +7,7 @@ import Link from "next/link";
 import { ArrowLeft } from "lucide-react";
 import { LogoTile } from "@/components/brand/Logo";
 import { band } from "@/lib/interview/report";
+import { buttonVariants } from "@/components/ui/button";
 import { cn } from "@/lib/utils";
 
 export const ease = [0.16, 1, 0.3, 1] as const;
@@ -94,10 +95,8 @@ export function ReportHeader({ actions }: { actions?: ReactNode }) {
 
 export const card = "rounded-xl border border-border bg-card";
 
-export const primaryBtn =
-  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-primary px-3.5 text-[13px] font-medium tracking-[-0.01em] text-primary-foreground transition-[background-color,transform] hover:bg-primary/90 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-primary/90 [&_svg]:size-4";
-export const secondaryBtn =
-  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border-strong bg-muted/40 px-3.5 text-[13px] font-medium tracking-[-0.01em] text-secondary-foreground transition-colors hover:border-border-strong hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4";
+export const primaryBtn = buttonVariants();
+export const secondaryBtn = buttonVariants({ variant: "outline" });
 
 /** Renders [placeholder] spans in a stronger answer as highlighted slots to fill in. */
 export function WithPlaceholders({ text }: { text: string }) {
diff --git a/apps/frontend/components/settings/SettingsView.tsx b/apps/frontend/components/settings/SettingsView.tsx
index ad49da3..b26e511 100644
--- a/apps/frontend/components/settings/SettingsView.tsx
+++ b/apps/frontend/components/settings/SettingsView.tsx
@@ -23,8 +23,6 @@ import { ApiError, signInHref } from "@/lib/api";
 import { cn } from "@/lib/utils";
 
 const errorText = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback);
-const inputCls = "h-10 border-border-strong bg-background text-[13px]";
-
 function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
   return (
     <div className="grid gap-1.5">
@@ -123,10 +121,10 @@ function ProfileSection({ account, onSaved }: { account: AccountInfo; onSaved: (
       <PanelTitle aside={<UserRound className="size-4" />}>Profile</PanelTitle>
       <form onSubmit={onSubmit} className="grid gap-4 p-5">
         <Field id="settings-name" label="Name" hint="Zara uses it to greet you in interviews." error={error}>
-          <Input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="name" aria-invalid={!!error} aria-describedby="settings-name-note" className={inputCls} />
+          <Input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="name" aria-invalid={!!error} aria-describedby="settings-name-note" />
         </Field>
         <Field id="settings-email" label="Email" hint="Used to sign in. It can't be changed yet.">
-          <Input id="settings-email" value={account.email} readOnly aria-describedby="settings-email-note" className={cn(inputCls, "text-muted-foreground")} />
+          <Input id="settings-email" value={account.email} readOnly aria-describedby="settings-email-note" className="text-muted-foreground" />
         </Field>
         <div>
           <Button type="submit" size="sm" disabled={!changed || saving}>
@@ -178,15 +176,15 @@ function PasswordSection({ account, onSaved }: { account: AccountInfo; onSaved:
         ) : null}
         {account.hasPassword ? (
           <Field id="settings-current" label="Current password" error={errors.current}>
-            <Input id="settings-current" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" aria-invalid={!!errors.current} aria-describedby="settings-current-note" className={inputCls} />
+            <Input id="settings-current" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" aria-invalid={!!errors.current} aria-describedby="settings-current-note" />
           </Field>
         ) : null}
         <div className="grid items-start gap-4 sm:grid-cols-2">
           <Field id="settings-new" label="New password" hint={`At least ${PASSWORD_MIN} characters.`} error={errors.next}>
-            <Input id="settings-new" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" aria-invalid={!!errors.next} aria-describedby="settings-new-note" className={inputCls} />
+            <Input id="settings-new" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" aria-invalid={!!errors.next} aria-describedby="settings-new-note" />
           </Field>
           <Field id="settings-confirm" label="Confirm new password" error={errors.confirm}>
-            <Input id="settings-confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" aria-invalid={!!errors.confirm} aria-describedby="settings-confirm-note" className={inputCls} />
+            <Input id="settings-confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" aria-invalid={!!errors.confirm} aria-describedby="settings-confirm-note" />
           </Field>
         </div>
         <div>
@@ -254,11 +252,11 @@ function DeleteSection({ account }: { account: AccountInfo }) {
             </DialogHeader>
             {account.hasPassword ? (
               <Field id="delete-password" label="Your password">
-                <Input id="delete-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={inputCls} />
+                <Input id="delete-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
               </Field>
             ) : null}
             <Field id="delete-confirm" label="Type DELETE to confirm">
-              <Input id="delete-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} className={inputCls} />
+              <Input id="delete-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} />
             </Field>
             {error ? (
               <p role="alert" className="m-0 rounded-lg border border-destructive/25 bg-destructive/[0.07] px-3 py-2 text-[12px] text-destructive">
```
