import { analyticsSummary, type AnalyticsSummary } from "@/lib/data";
import { EmptyState, Eyebrow, InternalLink, Panel } from "@/components/ui";
import { FUNDING_URL } from "@/lib/site";
import { pageMetadata, PAGE_DESCRIPTIONS } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy",
  description: PAGE_DESCRIPTIONS.privacy,
  path: "/privacy",
});
export const dynamic = "force-dynamic";

// The day page views started coming from the in-page beacon. Earlier page-view rows were deleted
// (mostly headless-browser crawlers); see CHANGELOG 2026-12-02.
const PAGE_VIEW_CUTOVER = "2026-12-02";

// The pledge — each is checked against the code, not aspirational.
const PLEDGE: { lead: string; body: string }[] = [
  {
    lead: "No cookies.",
    body: "Daylight sets none. There is no consent banner because there is nothing to consent to.",
  },
  {
    lead: "No third parties.",
    body: "No Google Analytics, no Meta pixel, no external fonts or CDNs. The page's own Content-Security-Policy (connect-src 'self') blocks it from sending requests anywhere but this server.",
  },
  {
    lead: "A page view counts only after you use the page.",
    body: "Once you move the pointer, tap, scroll or press a key, the page sends this server one small request: the page's path and the address you arrived from. The server adds 1 to that day's count for the route and the kind of referrer (plus the referring domain, if it's a .gov). Nothing else from the request is kept. Most crawlers load pages without any of that input, so they aren't counted. Neither is someone who opens a page and never touches it.",
  },
  {
    lead: "No IP addresses or user-agents.",
    body: "They are never written to a log or a database. The table below has no column that could hold one.",
  },
  {
    lead: "No fingerprint, no cross-site id.",
    body: "Nothing on this site can follow you to another site or link two of your visits.",
  },
  {
    lead: "Do Not Track is honored.",
    body: "If your browser sends the DNT signal, the page sends no counting request and the server records nothing, not even the aggregate count.",
  },
];

// Daylight measured against the same checks Floodlight runs on .gov pages. Static + structural,
// not a live scan — each line is verifiable in devtools or the response's CSP header.
const SELF_SCORECARD: { label: string; value: string }[] = [
  { label: "Third-party trackers", value: "0" },
  { label: "Session replay", value: "none" },
  { label: "Analytics disguised as first-party", value: "none" },
  { label: "Cookies set", value: "0" },
  { label: "Third-party network requests", value: "0" },
  { label: "External fonts / CDNs", value: "self-hosted" },
  { label: "Published privacy notice", value: "this page" },
];

const REF_KINDS: { key: string; label: string }[] = [
  { key: "direct", label: "Direct / bookmarks" },
  { key: "gov", label: "Referred by .gov" },
  { key: "search", label: "Search engines" },
  { key: "other", label: "Other sites" },
];

const EMPTY: AnalyticsSummary = {
  firstDay: null,
  firstPageViewDay: null,
  totalVisits: 0,
  govVisits: 0,
  feedPulls: 0,
  apiPulls: 0,
  topPaths: [],
  refKinds: [],
  govReferrers: [],
};

export default function PrivacyPage() {
  const a = safe(() => analyticsSummary(), EMPTY);
  const pulls = a.feedPulls + a.apiPulls;

  return (
    <div className="space-y-10">
      <div>
        <Eyebrow>daylight · privacy</Eyebrow>
        <h1 className="text-2xl font-semibold tracking-tight">Privacy, and what we count</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Daylight measures federal sites for how they watch the public. It would be incoherent to
          quietly do the same thing here. So this is the entire account of what Daylight records
          about your visit, stated as a commitment and then shown live from the data below.
        </p>
      </div>

      <section className="space-y-3">
        <Eyebrow>the pledge</Eyebrow>
        <Panel>
          <ul className="divide-y divide-edge">
            {PLEDGE.map((p) => (
              <li key={p.lead} className="flex items-start gap-3 px-4 py-3">
                <span className="mt-[3px] inline-block h-[7px] w-[7px] shrink-0 rounded-full border border-calm bg-calm/50" />
                <p className="text-sm leading-snug text-muted">
                  <strong className="font-semibold text-ink">{p.lead}</strong> {p.body}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      </section>

      <SelfScorecard />

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <Eyebrow>what we count · live</Eyebrow>
          <InternalLink href="/floodlight">The same lens, on .gov →</InternalLink>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-edge py-3">
          <Figure
            n={a.totalVisits.toLocaleString()}
            label={`page views since ${a.firstPageViewDay ?? PAGE_VIEW_CUTOVER}`}
          />
          <Figure n={a.govVisits.toLocaleString()} label="referred by .gov" />
          <Figure
            n={pulls.toLocaleString()}
            label={a.firstDay ? `feed and API pulls since ${a.firstDay}` : "feed and API pulls"}
          />
          <span className="font-mono text-xs text-faint">aggregate only</span>
        </div>

        <p className="max-w-2xl text-xs leading-relaxed text-faint">
          Page views start on {PAGE_VIEW_CUTOVER}. Before that, Daylight counted any page load that
          came in as a browser navigation, and crawlers that drive a real browser send exactly that.
          They opened thousands of change and domain pages a day and made up most of the old total.
          Page views from before {PAGE_VIEW_CUTOVER} were deleted. Feed and API pulls are counted on
          the server as before, and their earlier counts were kept. They include feed readers and
          scripts as well as people.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <TopPaths paths={a.topPaths} />
          <RefMix refKinds={a.refKinds} total={a.totalVisits} />
        </div>

        <GovReferrers referrers={a.govReferrers} />
      </section>

      <section className="space-y-3">
        <Eyebrow>what we retain</Eyebrow>
        <p className="max-w-2xl text-sm text-muted">
          This is the whole table. Every count above (page views and feed and API pulls alike) is a
          sum over rows shaped exactly like this: a date, which page, a coarse referrer class, the
          .gov domain when there is one, and a tally. The counting request is never stored; it only adds 1 to one of these rows.
        </p>
        <Panel className="overflow-x-auto p-4">
          <pre className="font-mono text-xs leading-relaxed text-muted">
{`analytics_hits
  day        2026-07-03      UTC date
  path       /domain/:name   which page: a route pattern, never a raw value
  ref_kind   gov             direct · gov · search · other
  ref_host   epa.gov         the .gov apex, kept only for .gov referrers
  count      14              how many times`}
          </pre>
        </Panel>
        <p className="max-w-2xl text-sm text-muted">
          There is no row anywhere else that records your visit, and no column here (or in any
          other table) for an IP address, a user-agent, a cookie, or a session id. They are not
          dropped from this page; they were never collected. The referrer host is stored only when
          it is a public <span className="font-mono text-ink">.gov</span> domain, so a reporter can
          see which agencies link here. Any other referring site is recorded only as search or
          other, without its name.
        </p>
        {FUNDING_URL ? (
          <p className="max-w-2xl text-sm text-muted">
            Daylight runs on one small always-on server. If you want to help keep it lit,{" "}
            <a href={FUNDING_URL} target="_blank" rel="noopener noreferrer" className="link">
              you can leave a tip
            </a>
            . The link carries no tracking and sends no referrer.
          </p>
        ) : null}
      </section>
    </div>
  );
}

function SelfScorecard() {
  return (
    <section className="space-y-3">
      <Eyebrow>daylight, by its own measure</Eyebrow>
      <Panel className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-edge pb-3">
          <span className="inline-flex items-center rounded-sm border border-calm/55 bg-calm/[0.08] px-2 py-[3px] font-mono text-[11px] uppercase leading-none tracking-[0.12em] text-calm">
            clean
          </span>
          <span className="font-mono text-xs text-muted">
            daylight.watch, against Floodlight&rsquo;s own checks
          </span>
        </div>
        <ul className="divide-y divide-edge">
          {SELF_SCORECARD.map((row) => (
            <li key={row.label} className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-sm text-muted">{row.label}</span>
              <span className="font-mono text-xs text-calm tabular-nums">{row.value}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 max-w-2xl text-xs leading-relaxed text-faint">
          Verify it yourself: open dev tools › Network on any Daylight page, or read the response&rsquo;s{" "}
          <span className="font-mono">content-security-policy</span> header. These are the same
          checks Floodlight runs on .gov pages, run against this site.
        </p>
      </Panel>
    </section>
  );
}

function TopPaths({ paths }: { paths: AnalyticsSummary["topPaths"] }) {
  const max = Math.max(1, ...paths.map((p) => p.count));
  return (
    <Panel className="p-4">
      <div className="mb-3">
        <span className="kicker">most-visited pages</span>
      </div>
      {paths.length === 0 ? (
        <p className="text-sm text-faint">Nothing yet.</p>
      ) : (
        <ul className="space-y-2.5">
          {paths.map((p) => (
            <li key={p.path} className="space-y-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate font-mono text-xs text-ink">{p.path}</span>
                <span className="shrink-0 font-mono text-xs text-faint tabular-nums">
                  {p.count.toLocaleString()}
                </span>
              </div>
              <Bar value={p.count} max={max} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function RefMix({ refKinds, total }: { refKinds: AnalyticsSummary["refKinds"]; total: number }) {
  const counts = new Map(refKinds.map((r) => [r.kind, r.count]));
  const max = Math.max(1, ...refKinds.map((r) => r.count));
  return (
    <Panel className="p-4">
      <div className="mb-3">
        <span className="kicker">where visitors come from</span>
      </div>
      <ul className="space-y-2.5">
        {REF_KINDS.map((k) => {
          const n = counts.get(k.key) ?? 0;
          const pct = total > 0 ? Math.round((n / total) * 100) : 0;
          return (
            <li key={k.key} className="space-y-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs text-ink">{k.label}</span>
                <span className="shrink-0 font-mono text-xs text-faint tabular-nums">
                  {n.toLocaleString()} · {pct}%
                </span>
              </div>
              <Bar value={n} max={max} tone={k.key === "gov" ? "signal" : "accent"} />
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function GovReferrers({ referrers }: { referrers: AnalyticsSummary["govReferrers"] }) {
  const max = Math.max(1, ...referrers.map((r) => r.count));
  return (
    <div className="space-y-2">
      <Eyebrow>.gov referrers</Eyebrow>
      <p className="max-w-2xl text-xs leading-relaxed text-faint">
        Which <span className="font-mono">.gov</span> pages people <em>followed a link from</em> to
        get here, read from the referrer and never from anyone&rsquo;s IP or network. It can&rsquo;t
        show where a visitor is, or whether they browse from a government network. A <span className="font-mono">.gov</span> with a strict referrer
        policy sends nothing, so this undercounts rather than over-claims.
      </p>
      {referrers.length === 0 ? (
        <EmptyState
          title="No one has followed a link here from a .gov page yet."
          hint="When someone does, that site's domain (like epa.gov) shows up in this list. It's the only referring site Daylight keeps."
        />
      ) : (
        <Panel>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-edge text-left font-mono text-[11px] uppercase tracking-wide text-faint">
                <th className="px-4 py-2.5 font-normal">Referring .gov</th>
                <th className="px-4 py-2.5 font-normal">Visits sent</th>
                <th className="hidden px-4 py-2.5 font-normal sm:table-cell">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge">
              {referrers.map((r) => (
                <tr key={r.host}>
                  <td className="px-4 py-2.5 font-mono text-xs text-ink">{r.host}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-muted tabular-nums">
                    {r.count.toLocaleString()}
                  </td>
                  <td className="hidden px-4 py-2.5 sm:table-cell">
                    <Bar value={r.count} max={max} tone="signal" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
    </div>
  );
}

function Bar({ value, max, tone = "accent" }: { value: number; max: number; tone?: "accent" | "signal" }) {
  const pct = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  const bg = tone === "signal" ? "bg-signal/70" : "bg-accent/70";
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-sm bg-raised">
      <div className={`h-full ${bg}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function Figure({ n, label }: { n: string; label: string }) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span className="font-mono text-base font-semibold tabular-nums text-ink">{n}</span>
      <span className="text-xs text-faint">{label}</span>
    </span>
  );
}

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}
