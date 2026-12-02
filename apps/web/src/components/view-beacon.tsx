"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Real input only. No `scroll`: a hash jump or scroll restoration fires it with nobody there.
const INPUT_EVENTS = ["pointerdown", "pointermove", "keydown", "touchstart", "wheel"] as const;

// Per page load, in memory only. Nothing is written to cookies or storage, so a later visit
// can't be linked to this one.
let engaged = false;
let firstView = true;

/**
 * Counts a page view for /privacy, once the reader has moved the pointer, tapped, scrolled the
 * wheel or pressed a key. Crawlers (including headless browsers, which look like real page loads
 * to the server) load pages without producing any input, so they aren't counted. The cost is a
 * small undercount of people who open a page and never touch it.
 *
 * Sends one POST to /hit per page viewed: `{ p: pathname, r: referrer }`. The referrer is sent for
 * the first page of a load only; after a client-side navigation it is empty (internal). After the
 * first input, later client-side navigations count immediately. Honors Do Not Track.
 */
export function ViewBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    if (navigator.doNotTrack === "1") return;
    const referrer = firstView ? document.referrer : "";
    firstView = false;

    let sent = false;
    const stop = () => {
      for (const ev of INPUT_EVENTS) window.removeEventListener(ev, onInput, true);
    };
    const send = () => {
      if (sent) return;
      sent = true;
      engaged = true;
      stop();
      const body = JSON.stringify({ p: pathname, r: referrer });
      try {
        if (navigator.sendBeacon?.("/hit", new Blob([body], { type: "application/json" }))) return;
      } catch {
        /* fall through to fetch */
      }
      fetch("/hit", {
        method: "POST",
        body,
        keepalive: true,
        headers: { "content-type": "application/json" },
      }).catch(() => {});
    };
    function onInput(e: Event) {
      if (e.isTrusted) send();
    }

    if (engaged) {
      send();
      return;
    }
    for (const ev of INPUT_EVENTS) window.addEventListener(ev, onInput, { capture: true, passive: true });
    return stop;
  }, [pathname]);

  return null;
}
