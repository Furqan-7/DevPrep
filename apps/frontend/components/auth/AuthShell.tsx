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
