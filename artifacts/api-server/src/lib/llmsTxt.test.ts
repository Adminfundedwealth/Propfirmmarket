import { describe, expect, it } from "vitest";
import { renderLlmsTxt } from "./llmsTxt";
import { getAboutPage, getSiteFacts, siteSummary } from "../../../propfirmmarket/src/lib/siteFacts";

describe("llms.txt", () => {
  const text = renderLlmsTxt();

  it("follows the llms.txt layout and carries the checked facts", () => {
    expect(text.startsWith("# PropFirmMarket\n\n> ")).toBe(true);
    expect(text).toContain(siteSummary());
    expect(text).toMatch(/^## Optional$/m);
    for (const name of getSiteFacts().rbiFirms) expect(text).toContain(name);
  });

  it("links only to absolute site URLs and has no broken values", () => {
    const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(20);
    for (const l of links) expect(l).toMatch(/^https:\/\/propfirmmarket\.in\//);
    expect(new Set(links).size).toBe(links.length);
    expect(text).not.toMatch(/undefined|NaN|null|\[object|\b[Oo]ur (own )?firm|same team/);
  });
});

describe("site facts", () => {
  it("give a dated direct answer and an About section after the review method", () => {
    const f = getSiteFacts();
    expect(f.firmCount).toBeGreaterThan(5);
    expect(siteSummary()).toContain(`last checked ${f.lastChecked}`);
    const ids = getAboutPage().sections.map((s) => s.id);
    expect(ids.indexOf("how-we-check-data")).toBe(ids.indexOf("how-we-review") + 1);
  });
});
