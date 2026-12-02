import {
  flag,
  isExcludedClientIp,
  isExcludedUserAgent,
  parseViewBeacon,
  VIEW_BEACON_MAX_BYTES,
} from "@daylight/core";

export const dynamic = "force-dynamic";

// The page-view beacon endpoint behind /privacy's visit counts. The page's own script
// (components/view-beacon.tsx) POSTs `{ p: pathname, r: referrer }` here once the reader has
// produced a real pointer, key or touch input. parseViewBeacon reduces that to the same bounded
// (route pattern, referrer class, .gov apex) bucket middleware used to record; nothing else is
// kept. Always answers 204 with no body, so the response says nothing about what was recorded.
//
// Same skip rules as middleware: DNT, the operator IP list and the bot User-Agent list. The IP
// and UA are read only to decide whether to skip and are never stored or logged. The browser's
// `sec-fetch-site: same-origin` is required, which keeps other sites from posting counts.
export async function POST(request: Request): Promise<Response> {
  const done = new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  try {
    if (!flag("FLAG_ANALYTICS")) return done;
    const h = request.headers;
    if (h.get("dnt") === "1") return done;
    if (h.get("sec-fetch-site") !== "same-origin") return done;
    const length = Number(h.get("content-length") ?? "0");
    if (length > VIEW_BEACON_MAX_BYTES) return done;
    const clientIp = h.get("fly-client-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    if (isExcludedClientIp(clientIp, process.env.DAYLIGHT_ANALYTICS_EXCLUDE_IPS)) return done;
    if (isExcludedUserAgent(h.get("user-agent"), process.env.DAYLIGHT_ANALYTICS_EXCLUDE_UA)) return done;

    const hit = parseViewBeacon(await request.text(), new URL(request.url).host);
    if (!hit) return done;
    const { recordClassifiedHit } = await import("@/lib/analytics-ingest");
    recordClassifiedHit(hit);
  } catch {
    /* best-effort; analytics never errors back to the page */
  }
  return done;
}
