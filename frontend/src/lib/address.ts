import type { AddressSuggestion } from "./types.ts";

const key = () => process.env.GOOGLE_MAPS_API_KEY;

export async function suggestAddresses(input: string, sessionToken: string): Promise<AddressSuggestion[]> {
  return key() ? suggestWithGoogle(input, sessionToken) : suggestWithoutKey(input);
}

async function suggestWithGoogle(input: string, sessionToken: string): Promise<AddressSuggestion[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key()! },
    body: JSON.stringify({
      input,
      sessionToken,
      includedRegionCodes: ["us"],
      includedPrimaryTypes: ["street_address", "premise", "subpremise"],
    }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`Google Places autocomplete returned ${res.status}: ${await res.text()}`);
  const data: { suggestions?: { placePrediction?: { placeId: string; text: { text: string } } }[] } =
    await res.json();
  return (data.suggestions ?? []).flatMap(({ placePrediction: p }) =>
    p ? [{ id: p.placeId, label: p.text.text.replace(/, USA$/, "") }] : [],
  );
}

export async function locatePlace(
  placeId: string,
  sessionToken: string,
): Promise<{ lat: number; lng: number }> {
  const url = new URL(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`);
  url.searchParams.set("sessionToken", sessionToken);
  const res = await fetch(url, {
    headers: { "X-Goog-Api-Key": key() ?? "", "X-Goog-FieldMask": "location" },
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`Google Place Details returned ${res.status}: ${await res.text()}`);
  const { location } = await res.json();
  return { lat: location.latitude, lng: location.longitude };
}

/** Fallback while there is no Google key: OpenStreetMap search plus the Census address search. */
async function suggestWithoutKey(input: string): Promise<AddressSuggestion[]> {
  const results = await Promise.allSettled([searchCensus(input), searchPhoton(input)]);
  const seen = new Set<string>();
  return results
    .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .filter((s) => !seen.has(s.label.toLowerCase()) && seen.add(s.label.toLowerCase()))
    .slice(0, 5);
}

async function searchPhoton(input: string): Promise<AddressSuggestion[]> {
  const url = new URL("https://photon.komoot.io/api/");
  url.search = new URLSearchParams({ q: input, limit: "8", lat: "33.75", lon: "-84.39" }).toString();
  const res = await fetch(url, { signal: AbortSignal.timeout(6_000) });
  if (!res.ok) return [];
  const data: {
    features: { geometry: { coordinates: [number, number] }; properties: Record<string, string> }[];
  } = await res.json();
  return data.features
    .filter(({ properties: p }) => p.countrycode === "US" && p.housenumber && p.street)
    .map(({ properties: p, geometry: { coordinates: c } }) => ({
      id: `${c[1]},${c[0]}`,
      label: `${p.housenumber} ${p.street}, ${[p.city, p.state].filter(Boolean).join(", ")} ${p.postcode ?? ""}`.trim(),
      point: { lat: c[1], lng: c[0] },
    }));
}

async function searchCensus(input: string): Promise<AddressSuggestion[]> {
  const url = new URL("https://geocoding.geo.census.gov/geocoder/locations/onelineaddress");
  url.search = new URLSearchParams({
    address: input,
    benchmark: "Public_AR_Current",
    format: "json",
  }).toString();
  const res = await fetch(url, { signal: AbortSignal.timeout(6_000) });
  if (!res.ok) return [];
  const data: {
    result?: { addressMatches?: { matchedAddress: string; coordinates: { x: number; y: number } }[] };
  } = await res.json();
  return (data.result?.addressMatches ?? []).map((m) => ({
    id: `${m.coordinates.y},${m.coordinates.x}`,
    label: m.matchedAddress,
    point: { lat: m.coordinates.y, lng: m.coordinates.x },
  }));
}
