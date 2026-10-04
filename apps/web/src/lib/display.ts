// Pure display helpers for the list pages — no React, so they are unit-testable.

/** "Jul 1, 2026 · 20:55 UTC" as plain text, for a value shown in a field rather than a <time>. */
export function fmtStamp(iso: string | null): string | null {
  if (!iso) return iso;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : `${fmtDay(iso)} · ${d.toISOString().slice(11, 16)} UTC`;
}

/** "Jul 1, 2026" (UTC) — the calendar day a record belongs to. */
export function fmtDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(d);
}

/** A 1-based page number from a query param; anything that isn't a positive integer is page 1. */
export function pageParam(v: string | string[] | undefined): number {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n >= 1 && n <= 100_000 ? n : 1;
}

/** Split a newest-first list into runs that share a UTC calendar day, preserving order. */
export function groupByDay<T>(rows: T[], isoOf: (row: T) => string | null): { day: string; rows: T[] }[] {
  const groups: { day: string; rows: T[] }[] = [];
  for (const row of rows) {
    const day = (isoOf(row) ?? "").slice(0, 10);
    const last = groups.at(-1);
    if (last && last.day === day) last.rows.push(row);
    else groups.push({ day, rows: [row] });
  }
  return groups;
}

/** Lookout's stored flag reason restates the apex and its owner ("… on trumprx.gov (Executive
 *  Office of the President / White House Office)"), which every list already shows beside the row.
 *  Returns just the part that says why the name was flagged, or null for the unflagged boilerplate. */
export function shortFlagReason(reason: string | null, apex: string): string | null {
  if (!reason) return null;
  if (/^new subdomain of /i.test(reason)) return null;
  const trimmed = reason.replace(/\s*\([^()]*\)\s*$/, "");
  const suffix = ` on ${apex}`;
  return trimmed.toLowerCase().endsWith(suffix.toLowerCase()) ? trimmed.slice(0, -suffix.length) : trimmed;
}
