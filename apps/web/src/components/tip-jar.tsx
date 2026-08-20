import { FUNDING_URL } from "@/lib/site";

/** The single support link. Deliberately self-hosted markup — no third-party script, iframe, or
 *  image: the strict per-request CSP (`middleware.ts`) blocks all three, and putting a tracker on
 *  the one site whose whole job is naming trackers would be self-defeating. One plain link out to
 *  Stripe's hosted checkout, where the visitor chooses the amount. Renders nothing when the link is
 *  blanked (DAYLIGHT_FUNDING_URL=""), keeping the "renders cleanly with no ask" invariant. */
export function TipJar({ className = "" }: { className?: string }) {
  if (!FUNDING_URL) return null;
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <a
        href={FUNDING_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-sm border border-accent/40 bg-accent/[0.08] px-3 py-1.5 font-mono text-xs text-accent no-underline transition-colors hover:bg-accent/15"
      >
        Leave a tip&nbsp;↗
      </a>
    </div>
  );
}
