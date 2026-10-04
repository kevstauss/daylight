import Link from "next/link";
import type { ReactNode } from "react";

import { fmtDay } from "@/lib/display";

export { HashChip } from "./hash-chip";
export { fmtDay, fmtStamp, groupByDay, pageParam, shortFlagReason } from "@/lib/display";

/** Section eyebrow — a module path, e.g. "ledger · ownership". Rendered as an <h2> (visually a
 *  kicker) so screen-reader users get a real heading outline to navigate each page's sections,
 *  not a wall of unlabeled lists below the lone <h1>. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <h2 className="kicker mb-2 flex items-center gap-2">{children}</h2>;
}

/** Severity as an official stamp — oxblood for high, ochre for notable, quiet for info.
 *  Facts, not verdicts: it marks what was observed, never editorializes. */
export function SeverityBadge({ severity }: { severity: string }) {
  const map: Record<string, string> = {
    high: "border-alarm/55 bg-alarm/[0.07] text-alarm",
    notable: "border-signal/55 bg-signal/[0.06] text-signal",
    info: "border-edgeStrong bg-transparent text-faint",
  };
  const label = severity === "high" || severity === "notable" ? severity : "info";
  // Fixed width so the stamp column is uniform and every row's content (domains, titles)
  // aligns down the left — an audit-ledger look. Used across all the list views.
  return (
    <span
      className={`inline-flex w-[4.5rem] shrink-0 items-center justify-center rounded-sm border px-1 py-[3px] font-mono text-[11px] uppercase leading-none tracking-[0.12em] ${map[label]}`}
    >
      {label}
    </span>
  );
}

/** Minute-precision UTC instant for display — `2026-07-01T16:53Z`. Seconds/ms are noise for this
 *  data. Returns the input unchanged if null or unparseable. The single date-format seam: use this
 *  (or <Timestamp>) everywhere a raw ISO would otherwise be shown. */
export function fmtInstant(iso: string | null): string | null {
  if (!iso) return iso;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : `${d.toISOString().slice(0, 16)}Z`;
}

/** A UTC timestamp, written for people: "Jul 1, 2026 · 20:55 UTC". The exact instant stays in the
 *  machine-readable dateTime attr and the hover title, and a screen reader gets the long form.
 *  `part="time"` drops the date for rows that already sit under a <DayHeading>. */
export function Timestamp({
  iso,
  prefix,
  part = "full",
}: {
  iso: string | null;
  prefix?: string;
  part?: "full" | "time";
}) {
  if (!iso) return <span className="font-mono text-xs text-faint tabular-nums">—</span>;
  const d = new Date(iso);
  const valid = !Number.isNaN(d.getTime());
  const human = valid
    ? `${new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(d)} UTC`
    : iso;
  const time = valid ? `${d.toISOString().slice(11, 16)} UTC` : "";
  return (
    <time
      dateTime={iso}
      title={fmtInstant(iso) ?? iso}
      className="whitespace-nowrap font-mono text-xs text-faint tabular-nums"
      aria-label={prefix ? `${prefix} ${human}` : human}
    >
      {prefix ? <span aria-hidden="true">{prefix} </span> : null}
      {!valid ? (
        <span aria-hidden="true">{iso}</span>
      ) : part === "time" ? (
        <span aria-hidden="true">{time}</span>
      ) : (
        <span aria-hidden="true">
          {fmtDay(iso)} · {time}
        </span>
      )}
    </time>
  );
}

/** The band that heads one day's rows inside a list panel, so a long log reads as dated chapters
 *  instead of one unbroken column of timestamps. */
export function DayHeading({ day, count, noun = "change" }: { day: string; count: number; noun?: string }) {
  return (
    <h3 className="flex items-baseline justify-between gap-3 border-b border-edge bg-paper/70 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
      <span>{day ? fmtDay(day) : "undated"}</span>
      <span className="text-faint">
        {count.toLocaleString()} {noun}
        {count === 1 ? "" : "s"}
      </span>
    </h3>
  );
}

/** A list that shows its first `initial` rows and tucks the rest behind a native <details> — no
 *  script, and every row stays in the page (findable, linkable, printable). */
export function FoldList<T>({
  items,
  initial,
  noun,
  children,
}: {
  items: T[];
  initial: number;
  noun: string;
  children: (item: T) => ReactNode;
}) {
  const head = items.slice(0, initial);
  const rest = items.slice(initial);
  return (
    <>
      <ul className="divide-y divide-edge">{head.map(children)}</ul>
      {rest.length > 0 ? (
        <details className="group border-t border-edge">
          <summary className="cursor-pointer select-none px-4 py-2.5 font-mono text-xs text-muted hover:text-ink">
            <span className="group-open:hidden">
              Show {rest.length.toLocaleString()} more {noun}
              {rest.length === 1 ? "" : "s"}
            </span>
            <span className="hidden group-open:inline">Show fewer</span>
          </summary>
          <ul className="divide-y divide-edge border-t border-edge">{rest.map(children)}</ul>
        </details>
      ) : null}
    </>
  );
}

/** Older / newer links under a paged list. Page 1 is the bare URL, so existing links keep working. */
export function Pager({
  page,
  pageSize,
  total,
  hrefFor,
  noun,
}: {
  page: number;
  pageSize: number;
  total: number;
  hrefFor: (page: number) => string;
  noun: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 font-mono text-xs text-faint">
      <span>
        {from.toLocaleString()}–{to.toLocaleString()} of {total.toLocaleString()} {noun}
      </span>
      {pages > 1 ? (
        <span className="flex items-center gap-4">
          {page > 1 ? (
            <Link href={hrefFor(page - 1)} rel="prev" className="link">
              ← newer
            </Link>
          ) : null}
          <span>
            page {page} of {pages.toLocaleString()}
          </span>
          {page < pages ? (
            <Link href={hrefFor(page + 1)} rel="next" className="link">
              older →
            </Link>
          ) : null}
        </span>
      ) : null}
    </nav>
  );
}

/** Filter chip — the pill used for severity / flag filters on the list pages. */
export function FilterChip({
  href,
  active,
  title,
  children,
}: {
  href: string;
  active: boolean;
  title?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      title={title}
      aria-current={active ? "true" : undefined}
      className={`rounded-full border px-3 py-1 font-mono text-xs transition-colors ${
        active ? "border-ink bg-ink text-panel" : "border-edgeStrong text-muted hover:border-ink hover:text-ink"
      }`}
    >
      {children}
    </Link>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-sm border border-edge bg-panel ${className ?? ""}`}>{children}</div>
  );
}

export function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="link">
      {children}
    </a>
  );
}

/** "source →" — the exact public artifact a change/finding was observed in (commit blob / crt.sh /
 *  wayback). Makes every row one-click re-verifiable. Renders nothing when there's no source. */
export function SourceRef({ href, label }: { href: string | null | undefined; label?: string }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-mono text-xs text-muted underline decoration-edgeStrong underline-offset-2 hover:text-ink"
    >
      {label ?? "source"} →
    </a>
  );
}

export function InternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="link">
      {children}
    </Link>
  );
}

/** In-page anchor links for a page that stacks more than one long list — the second list is easy
 *  to miss below the first's fold. Pair each link with a section carrying that id + scroll-mt-4
 *  (the /domain answer strip is the original of this pattern). */
export function JumpRow({ links }: { links: { href: string; label: string }[] }) {
  return (
    <nav
      aria-label="Sections on this page"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs"
    >
      <span className="text-faint">on this page:</span>
      {links.map((l) => (
        <a
          key={l.href}
          href={l.href}
          className="text-muted underline decoration-dotted underline-offset-2 hover:text-ink"
        >
          {l.label}
        </a>
      ))}
    </nav>
  );
}

/** Graceful empty state — an invitation, in the interface's voice (never an apology). */
export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-sm border border-dashed border-edgeStrong bg-panel/60 px-5 py-7">
      <p className="text-sm text-ink">{title}</p>
      {hint ? <p className="mt-1 max-w-measure text-xs leading-relaxed text-faint">{hint}</p> : null}
    </div>
  );
}
