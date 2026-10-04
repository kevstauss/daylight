import { describe, expect, it } from "vitest";
import { fmtStamp, groupByDay, pageParam, shortFlagReason } from "./display";

describe("shortFlagReason", () => {
  it("drops the unflagged boilerplate entirely", () => {
    expect(shortFlagReason("new subdomain of energy.gov (Department of Energy / OCIO)", "energy.gov")).toBeNull();
  });

  it("keeps why a name was flagged, without the apex and owner the row already shows", () => {
    expect(
      shortFlagReason(
        "high-signal subdomain label staging on trumprx.gov (Executive Office of the President / White House Office)",
        "trumprx.gov",
      ),
    ).toBe("high-signal subdomain label staging");
  });

  it("keeps a function-mimic reason whole — the apex there is part of the finding", () => {
    expect(
      shortFlagReason(
        "looks like vote.gov hosted under ndstudio.gov (Executive Office of the President / White House Office)",
        "ndstudio.gov",
      ),
    ).toBe("looks like vote.gov hosted under ndstudio.gov");
  });

  it("passes through null and reasons with no owner suffix", () => {
    expect(shortFlagReason(null, "x.gov")).toBeNull();
    expect(shortFlagReason("subdomain label cdn", "x.gov")).toBe("subdomain label cdn");
  });
});

describe("groupByDay", () => {
  it("groups consecutive rows by UTC day and preserves order", () => {
    const rows = [
      { id: 1, at: "2026-10-04T00:17:00.000Z" },
      { id: 2, at: "2026-10-03T23:59:00.000Z" },
      { id: 3, at: "2026-10-03T00:01:00.000Z" },
      { id: 4, at: null },
    ];
    const groups = groupByDay(rows, (r) => r.at);
    expect(groups.map((g) => [g.day, g.rows.map((r) => r.id)])).toEqual([
      ["2026-10-04", [1]],
      ["2026-10-03", [2, 3]],
      ["", [4]],
    ]);
  });
});

describe("fmtStamp", () => {
  it("writes a UTC instant for people and leaves bad input alone", () => {
    expect(fmtStamp("2026-07-01T20:55:12.000Z")).toBe("Jul 1, 2026 · 20:55 UTC");
    expect(fmtStamp("not a date")).toBe("not a date");
    expect(fmtStamp(null)).toBeNull();
  });
});

describe("pageParam", () => {
  it("accepts positive integers and falls back to page 1 for anything else", () => {
    expect(pageParam("3")).toBe(3);
    expect(pageParam(["2", "9"])).toBe(2);
    for (const bad of [undefined, "", "0", "-1", "1.5", "abc", "1e9"]) expect(pageParam(bad)).toBe(1);
  });
});
