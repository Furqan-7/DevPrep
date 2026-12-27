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
