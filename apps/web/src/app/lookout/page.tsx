import { notFound } from "next/navigation";
import Link from "next/link";
import type { ChangeRow, SubdomainRow } from "@/lib/data";
import { githubActivity, githubRepoStats, searchSubdomains, subdomainCount, subdomainMatchCount } from "@/lib/data";
import { flags } from "@/lib/flags";
import {
  EmptyState,
  Eyebrow,
  FilterChip,
  FoldList,
  JumpRow,
  Pager,
  pageParam,
  Panel,
  SeverityBadge,
  shortFlagReason,
  Timestamp,
} from "@/components/ui";
import { ModuleIcon } from "@/components/module-icon";
import { pageMetadata, PAGE_DESCRIPTIONS } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbLd, webPageLd } from "@/lib/structured-data";

export const metadata = pageMetadata({
  title: "Lookout",
  description: PAGE_DESCRIPTIONS.lookout,
  path: "/lookout",
  feeds: { rss: "/lookout/feed.xml", json: "/lookout/feed.json" },
});
export const dynamic = "force-dynamic";

const str = (v: string | string[] | undefined): string =>
  (Array.isArray(v) ? v[0] : v)?.trim() ?? "";

const PAGE_SIZE = 200;

const SEV_RANK: Record<string, number> = { high: 0, notable: 1 };

/** Consecutive rows under one apex become one block: a backfill lands dozens of names for the same
 *  apex at once, and a block with its flagged names first reads far faster than the same owner
 *  line repeated on every row. Order between blocks stays newest-first. */
function groupByApex(rows: SubdomainRow[]): { apex: string; org: string | null; rows: SubdomainRow[] }[] {
  const groups: { apex: string; org: string | null; rows: SubdomainRow[] }[] = [];
  for (const r of rows) {
    const last = groups.at(-1);
    if (last && last.apex === r.apex) last.rows.push(r);
    else groups.push({ apex: r.apex, org: r.apex_owner_org, rows: [r] });
  }
  for (const g of groups) {
    g.rows = g.rows
      .map((r, i) => ({ r, i }))
      .sort((x, y) => (SEV_RANK[x.r.flag_severity ?? ""] ?? 2) - (SEV_RANK[y.r.flag_severity ?? ""] ?? 2) || x.i - y.i)
      .map((x) => x.r);
  }
  return groups;
}

export default async function LookoutPage({
  searchParams,
}: {
  searchParams: Promise<{ [k: string]: string | string[] | undefined }>;
}) {
  const f = flags();
  if (!f.lookout) notFound();
  const sp = await searchParams;
  const q = str(sp.q);
  const severity = ["high", "notable", "info"].includes(str(sp.severity)) ? str(sp.severity) : undefined;

  const page = pageParam(sp.page);
  // Changing the severity filter returns to page 1.
  const pageHref = (sev: string, n = 1): string => {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (sev) qs.set("severity", sev);
    if (n > 1) qs.set("page", String(n));
    const s = qs.toString();
    return s ? `/lookout?${s}` : "/lookout";
  };
  const sevHref = (sev: string): string => pageHref(sev);

  const matching = safe(() => subdomainMatchCount({ q: q || undefined, severity }), 0);
  const rows = safe(
    () => searchSubdomains({ q: q || undefined, severity, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    [],
  );
  const total = safe(() => subdomainCount(), 0);
  const ghEvents = f.github ? safe(() => githubActivity(30), [] as ChangeRow[]) : [];
  const ghStats = f.github ? safe(() => githubRepoStats(), { repos: 0, orgs: 0 }) : { repos: 0, orgs: 0 };

  return (
    <div className="space-y-6">
      <JsonLd data={webPageLd({ type: "CollectionPage", name: "Lookout", description: PAGE_DESCRIPTIONS.lookout, path: "/lookout" })} />
      <JsonLd data={breadcrumbLd([{ name: "Daylight", path: "/" }, { name: "Lookout", path: "/lookout" }])} />
      <div>
        <div className="flex items-center gap-2.5"><ModuleIcon name="lookout" className="h-6 w-6 shrink-0 text-ink" /><h1 className="text-2xl font-semibold tracking-tight">Lookout</h1></div>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          New <code className="font-mono text-ink">.gov</code> subdomains as they appear in public
          Certificate Transparency logs — flagged when a name looks like a preview/staging/infra
          host or mimics another agency&rsquo;s function. Existence-only: we note that a cert exists;
          we never connect to the host. Watching {total.toLocaleString()} known subdomains
          {f.github ? ", plus new public repositories under watched federal GitHub orgs" : ""}.
        </p>
      </div>

      {f.github ? (
        <JumpRow
          links={[
            { href: "#subdomains", label: "new subdomains" },
            { href: "#github", label: "federal GitHub activity" },
          ]}
        />
      ) : null}

      <section id="subdomains" className="scroll-mt-4 space-y-4">
      {f.github ? <Eyebrow>lookout · new subdomains (certificate transparency)</Eyebrow> : null}
      <form action="/lookout" method="get" className="flex gap-2">
        {severity ? <input type="hidden" name="severity" value={severity} /> : null}
        <input
          type="search"
          name="q"
          defaultValue={q}
          aria-label="Search subdomains"
          placeholder="Search a subdomain, apex, or owner (e.g. analytics, previews, ndstudio)…"
          className="w-full rounded border border-edge bg-panel px-3 py-2 text-sm text-ink placeholder:text-faint focus:border-accent"
        />
        <button
          type="submit"
          className="rounded border border-edge bg-panel px-4 py-2 font-mono text-xs text-ink hover:border-ink"
        >
          Search
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-1.5">
        <FilterChip href={sevHref("")} active={!severity}>All</FilterChip>
        <FilterChip href={sevHref("high")} active={severity === "high"}>High</FilterChip>
        <FilterChip href={sevHref("notable")} active={severity === "notable"}>Notable</FilterChip>
        <FilterChip href={sevHref("info")} active={severity === "info"}>Info</FilterChip>
        <Link href="/lookout/feed.xml" className="link ml-2 font-mono text-xs">
          feed (RSS)
        </Link>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title={q || severity ? "No subdomains match." : "No subdomains recorded yet."}
          hint="Run the Lookout backfill (crt.sh) to populate cert history for the watched apexes."
        />
      ) : (
        <div className="space-y-3">
          {groupByApex(rows).map((g, gi) => {
            const flagged = g.rows.filter((r) => r.flag_severity === "high" || r.flag_severity === "notable").length;
            return (
              <Panel key={`${g.apex}-${gi}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-edge bg-paper/70 px-4 py-2">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5">
                    <Link href={`/domain/${encodeURIComponent(g.apex)}`} className="link font-mono text-sm">
                      {g.apex}
                    </Link>
                    {g.org ? <span className="text-xs text-muted">{g.org}</span> : null}
                  </div>
                  <span className="font-mono text-[11px] text-faint">
                    {g.rows.length} subdomain{g.rows.length === 1 ? "" : "s"}
                    {flagged ? ` · ${flagged} flagged` : ""}
                  </span>
                </div>
                <FoldList items={g.rows} initial={Math.max(6, flagged)} noun="subdomain">
                  {(r) => {
                    const why = shortFlagReason(r.flag_reason, r.apex);
                    return (
                      <li key={r.fqdn} className="flex items-start gap-3 px-4 py-2">
                        <SeverityBadge severity={r.flag_severity ?? "info"} />
                        <div className="flex min-w-0 flex-1 flex-col gap-x-3 gap-y-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                          <div className="min-w-0">
                            <Link
                              href={`/domain/${encodeURIComponent(r.fqdn)}`}
                              className="break-all font-mono text-sm text-ink underline decoration-transparent underline-offset-2 hover:decoration-alarm"
                            >
                              {r.fqdn}
                            </Link>
                            {why ? <span className="ml-2 text-xs text-muted">{why}</span> : null}
                          </div>
                          <Timestamp iso={r.first_seen} prefix="first seen" />
                        </div>
                      </li>
                    );
                  }}
                </FoldList>
              </Panel>
            );
          })}
        </div>
      )}
      <Pager
        page={page}
        pageSize={PAGE_SIZE}
        total={matching}
        hrefFor={(n) => pageHref(severity ?? "", n)}
        noun="subdomains"
      />
      </section>

      {/* ── Federal GitHub activity — the same "existence, never access" watch, aimed at code ── */}
      {f.github ? (
        <section id="github" className="scroll-mt-4 space-y-3">
          <Eyebrow>lookout · federal GitHub activity</Eyebrow>
          <p className="max-w-2xl text-sm text-muted">
            New public repositories and first commits under watched federal GitHub organizations,
            from the public GitHub API. A repo appearing here is often the first public trace of a
            project — sometimes before its <code className="font-mono text-ink">.gov</code> exists.
            {ghStats.repos > 0
              ? ` Tracking ${ghStats.repos.toLocaleString()} public repos across ${ghStats.orgs} org${ghStats.orgs === 1 ? "" : "s"}.`
              : ""}
          </p>
          {ghEvents.length === 0 ? (
            <EmptyState
              title="No new repos observed yet."
              hint="The watched orgs' existing repositories were baselined silently; an event lands here the first time a new repo or a first commit appears after that baseline."
            />
          ) : (
            <Panel>
              <ul className="divide-y divide-edge">
                {ghEvents.map((c) => (
                  <li key={c.id} className="flex items-start gap-3 px-4 py-3">
                    <SeverityBadge severity={c.severity} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-ink">{c.reason}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-faint">
                        <Link href={`/domain/${encodeURIComponent(c.domain)}`} className="link">
                          {c.domain}
                        </Link>
                        <Timestamp iso={c.detected_at} prefix="observed" />
                        {c.source_url ? (
                          <a href={c.source_url} className="link" rel="nofollow noopener">
                            source →
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </section>
      ) : null}
    </div>
  );
}

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}
