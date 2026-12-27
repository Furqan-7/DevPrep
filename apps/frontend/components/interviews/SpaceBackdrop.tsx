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
