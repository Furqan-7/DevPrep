import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { SECONDARY } from "@/components/auth/styles";
import { CONTACT_EMAIL } from "@/lib/site";

export interface LegalSection {
  title: string;
  /** Plain paragraphs, lists and links; this page styles them. */
  body: ReactNode;
}

const TEXT =
  "text-[14.5px] leading-[1.7] text-secondary-foreground [&_a]:text-foreground [&_a]:underline [&_a]:decoration-[#4a4a4a] [&_a]:underline-offset-[3px] [&_a:hover]:decoration-[#8a8a8a] [&_h3]:mt-6 [&_h3]:text-[14.5px] [&_h3]:font-medium [&_h3]:text-foreground [&_p+p]:mt-4 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:marker:text-subtle-foreground [&_ul+p]:mt-4";

/** The terms and the privacy policy: one column of text, with the main points first. */
export function LegalPage({ title, updated, short, sections }: { title: string; updated: string; short: string[]; sections: LegalSection[] }) {
  return (
    <div data-theme="dark" data-app className="min-h-dvh bg-background font-sans tracking-[-0.01em] text-foreground">
      <header className="mx-auto flex h-[62px] max-w-[1160px] items-center justify-between px-6">
        <Logo />
        <Link href="/auth/signin" className={SECONDARY}>
          Sign in
        </Link>
      </header>

      <main className="mx-auto max-w-[680px] px-6 pb-20 pt-14 sm:pt-20">
        <h1 className="text-[34px] font-medium leading-[40px] tracking-[-0.045em] text-white">{title}</h1>
        <p className="mt-3 text-[13px] text-muted-foreground">Last updated {updated}</p>

        <div className="mt-9 rounded-xl border bg-card px-5 py-5 sm:px-6">
          <h2 className="text-[13px] font-medium">In short</h2>
          <div className={TEXT}>
            <ul>
              {short.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
        </div>

        <nav aria-label="Contents" className="mt-9">
          <ol className="grid gap-x-8 gap-y-2 text-[13px] text-muted-foreground sm:grid-cols-2">
            {sections.map((s, i) => (
              <li key={s.title}>
                <a href={`#s${i + 1}`} className="transition-colors hover:text-foreground">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {sections.map((s, i) => (
          <section key={s.title} id={`s${i + 1}`} className="mt-10 scroll-mt-6 border-t pt-10">
            <h2 className="mb-3 text-[18px] font-medium leading-6 tracking-[-0.03em]">
              {i + 1}. {s.title}
            </h2>
            <div className={TEXT}>{s.body}</div>
          </section>
        ))}
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-[680px] flex-wrap items-center gap-x-6 gap-y-2 px-6 py-6 text-[12.5px] text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-foreground">
            Home
          </Link>
          <Link href="/terms" className="transition-colors hover:text-foreground">
            Terms
          </Link>
          <Link href="/privacy" className="transition-colors hover:text-foreground">
            Privacy
          </Link>
          <a href={`mailto:${CONTACT_EMAIL}`} className="transition-colors hover:text-foreground">
            Contact
          </a>
        </div>
      </footer>
    </div>
  );
}

/** Our email address, as a link. */
export const Email = () => <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
