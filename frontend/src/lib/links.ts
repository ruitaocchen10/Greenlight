const WANTED = /fee[\s_-]*schedule|schedule[\s_-]*of[\s_-]*fees|permit[\s_-]*fees/i;

/** One key per page, so http/https, www, case and trailing-slash variants aren't read twice. */
export function pageKey(url: string): string {
  const u = new URL(url);
  return `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}${u.search}`.toLowerCase();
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
