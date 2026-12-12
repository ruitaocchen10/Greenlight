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
  for (const [, text, href] of markdown.matchAll(/\[([^\]]*)\]\(\s*<?([^)\s>]+)[^)]*\)/g)) {
    if (!URL.canParse(href, baseUrl)) continue;
    const url = new URL(href, baseUrl);
    if (!/^https?:$/.test(url.protocol)) continue;
    url.hash = "";
    if (WANTED.test(text) || WANTED.test(url.pathname)) links.push(url.href);
  }
  return [...new Set(links)];
}
