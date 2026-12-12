import type { Page } from "./types.ts";

const WANTED = /fee[\s_-]*schedule|schedule[\s_-]*of[\s_-]*fees|permit[\s_-]*fees/i;

/** One key per page, so http/https, www, case and trailing-slash variants aren't read twice. */
export function pageKey(url: string): string {
  const u = new URL(url);
  return `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}${u.search}`.toLowerCase();
}

/** A readable link name, for pages whose own title is a file path or a website-builder placeholder. */
export function readableTitle(title: string | undefined, url: string): string {
  const cleaned = title?.replace(/\s*-\s*CivicPlus\.CMS\.FAQ$/i, "").replace(/^\[PDF\]\s*/, "").trim();
  if (cleaned && !URL.canParse(cleaned)) return cleaned.slice(0, 300);
  const file = new URL(url).pathname.split("/").pop() ?? "";
  let name = file;
  try {
    name = decodeURIComponent(file);
  } catch {}
  return name.replace(/\.\w+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 300) || new URL(url).hostname;
}

/** Fee schedules are usually a PDF linked from a permit page, which site search tends to miss. */
export function feeScheduleLinks(markdown: string, baseUrl: string): string[] {
  const links: string[] = [];
  for (const { text, url } of webLinks(markdown, baseUrl)) {
    url.hash = "";
    if (WANTED.test(text) || WANTED.test(url.pathname)) links.push(url.href);
  }
  return [...new Set(links)];
}

function* webLinks(markdown: string, baseUrl: string): Generator<{ text: string; url: URL }> {
  for (const [, text, href] of markdown.matchAll(/(?<!!)\[([^\]]*)\]\(\s*<?([^)\s>]+)[^)]*\)/g)) {
    if (!URL.canParse(href, baseUrl)) continue;
    const url = new URL(href, baseUrl);
    if (/^https?:$/.test(url.protocol)) yield { text: text.trim(), url };
  }
}

const USEFUL = /appl(?:y|ication)|permit|\bforms?\b|portal|affidavit|checklist|submit|inspection|\bfees?\b|zoning|plan review/i;

/** Every page we read, plus the permit forms and portals those pages link to. Portals are often on another site. */
export function officialLinks(pages: Page[]): { url: string; text: string }[] {
  const links = new Map(pages.map((p) => [new URL(p.url).href, p.title]));
  for (const page of pages) {
    for (const { text, url } of webLinks(page.text, page.url)) {
      if (text && (USEFUL.test(text) || USEFUL.test(url.pathname)) && !links.has(url.href)) links.set(url.href, text);
    }
  }
  return [...links].map(([url, text]) => ({ url, text: text.slice(0, 120) }));
}
