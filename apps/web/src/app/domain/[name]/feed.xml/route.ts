import { renderRss } from "@daylight/feeds";
import { domainFeedRows, toFeedEntries, type ChangeRow } from "@/lib/data";
import { flags } from "@/lib/flags";
import { originFromRequest, SITE_NAME } from "@/lib/site";

export const dynamic = "force-dynamic";

// Everything Daylight records about one name, newest first — the "subscribe to a name" feed.
export async function GET(req: Request, ctx: { params: Promise<{ name: string }> }): Promise<Response> {
  if (!flags().registry) return new Response("Not found", { status: 404 });
  const { name } = await ctx.params;
  const domain = safeDecode(name).trim().toLowerCase();

  let rows: ChangeRow[] | null = null;
  try {
    rows = domainFeedRows(domain);
  } catch {
    rows = null;
  }
  if (!rows) return new Response("Not found", { status: 404 });

  const origin = originFromRequest(req);
  const path = `/domain/${encodeURIComponent(domain)}`;
  const xml = renderRss(toFeedEntries(rows), {
    title: `${SITE_NAME} — ${domain}`,
    description: `Every change Daylight records for ${domain}: ownership, security contact, subdomains, trackers and removals.`,
    siteUrl: origin,
    feedUrl: `${origin}${path}/feed.xml`,
  });
  return new Response(xml, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, max-age=300",
    },
  });
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
