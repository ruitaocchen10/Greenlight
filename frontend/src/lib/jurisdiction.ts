import type { Jurisdiction } from "./types.ts";

/** Official website domains for the places we test. Anywhere else, research finds the domain first. */
const KNOWN_DOMAINS: Record<string, string> = {
  "GA:city:atlanta": "atlantaga.gov",
  "GA:city:sandy springs": "sandyspringsga.gov",
  "GA:city:brookhaven": "brookhavenga.gov",
  "GA:city:decatur": "decaturga.com",
  "GA:county:dekalb county": "dekalbcountyga.gov",
  "GA:county:fulton county": "fultoncountyga.gov",
};

export function knownDomain(j: Jurisdiction): string | undefined {
  return KNOWN_DOMAINS[`${j.state}:${j.kind}:${j.name.toLowerCase()}`];
}

/** States where towns and townships, not counties, govern land outside cities. */
const TOWN_STATES = new Set(["CT", "ME", "MA", "MI", "MN", "NH", "NJ", "NY", "PA", "RI", "VT", "WI"]);

type Geography = { NAME: string; BASENAME: string; FUNCSTAT: string; STUSAB?: string };

export function fromGeographies(geo: Record<string, Geography[] | undefined>): Jurisdiction | null {
  const state = geo["States"]?.[0]?.STUSAB;
  if (!state) return null;
  const county = geo["Counties"]?.[0]?.NAME ?? null;
  const place = geo["Incorporated Places"]?.find((p) => p.FUNCSTAT === "A");
  const town = TOWN_STATES.has(state)
    ? geo["County Subdivisions"]?.find((t) => t.FUNCSTAT === "A")
    : undefined;

  if (place) return { name: place.BASENAME, kind: "city", county, state, confirmed: true };
  if (town) return { name: town.NAME, kind: "city", county, state, confirmed: true };
  if (county) return { name: county, kind: "county", county, state, confirmed: true };
  return null;
}

/** Which government's boundary contains this map point. Never uses the Mailing City. */
export async function lookupJurisdiction(lat: number, lng: number): Promise<Jurisdiction | null> {
  const url = new URL("https://geocoding.geo.census.gov/geocoder/geographies/coordinates");
  url.search = new URLSearchParams({
    x: String(lng),
    y: String(lat),
    benchmark: "Public_AR_Current",
    vintage: "Current_Current",
    format: "json",
  }).toString();
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Census boundary lookup returned ${res.status}`);
  const data = await res.json();
  return fromGeographies(data.result?.geographies ?? {});
}
