import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { CONTACT_EMAIL } from "@/lib/site";

/** A whole page with only a message: no such page, or something broke. */
export function MessagePage({ title, sub, body, children }: { title: string; sub: string; body: string; children: ReactNode }) {
  return (
    <div data-theme="dark" data-app className="flex min-h-dvh flex-col bg-background px-6 font-sans text-foreground sm:px-10">
      <header className="flex h-[62px] shrink-0 items-center">
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center pb-[18vh] pt-10">
        <h1 className="m-0 text-[34px] font-medium leading-[40px] tracking-[-0.045em]">
          <span className="block text-white">{title}</span>
          <span className="block text-[#a9a9a9]">{sub}</span>
        </h1>
        <p className="m-0 mt-[18px] text-[14.5px] leading-[1.6] tracking-[-0.01em] text-[#bcbcbc]">{body}</p>
        <div className="mt-8 flex flex-wrap gap-2.5">{children}</div>
        <p className="m-0 mt-10 text-[13px] text-muted-foreground">
          Still stuck?{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-foreground underline decoration-[#4a4a4a] underline-offset-[3px] transition-colors hover:decoration-[#8a8a8a]">
            Write to us
          </a>
        </p>
      </main>
    </div>
  );
}
