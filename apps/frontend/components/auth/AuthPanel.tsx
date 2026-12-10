"use client";

import { motion } from "motion/react";
import { serif } from "@/lib/fonts";
import { useReveal } from "./AuthShell";

/** Headline and one line of copy for the side panel of the auth pages. */
export function AuthPanel({ title, accent, body }: { title: string; accent: string; body: string }) {
  const reveal = useReveal();
  return (
    <>
      <motion.h2 {...reveal(0.25)} className="m-0 text-[52px] font-medium leading-[1.04] tracking-[-0.05em]">
        {title}{" "}
        <em className={`${serif.className} font-normal tracking-normal`} style={{ fontStyle: "italic" }}>
          {accent}
        </em>
      </motion.h2>
      <motion.p {...reveal(0.35)} className="mt-4 max-w-[380px] text-[15.5px] leading-[1.5] tracking-[-0.03em] text-white/56">
        {body}
      </motion.p>
    </>
  );
}
