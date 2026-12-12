import type { AddressSuggestion, Jurisdiction } from "./types.ts";

/** "4362 Peachtree Rd NE, Atlanta, GA 30319" -> "Atlanta". Null unless a city comes before the state. */
function mailingCity(address: string): string | null {
  const city = address.match(/,\s*([^,\d]+?)\s*,\s*(?:[A-Za-z]{2}|Georgia)\b/)?.[1];
  return city ? city.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : null;
}

export function placeName(j: Jurisdiction): string {
  return j.kind === "county" ? `unincorporated ${j.name}` : j.name;
}

/** The Mailing City when it would mislead the homeowner about who governs the lot. */
export function misleadingCity(j: Jurisdiction, address: AddressSuggestion): string | null {
  // Google often relabels an address with its real city, so what the homeowner typed comes first.
  const mailing = mailingCity(address.typed ?? "") ?? mailingCity(address.label);
  return mailing && mailing.toLowerCase() !== j.name.toLowerCase() ? mailing : null;
}

export function streetLine(address: AddressSuggestion): string {
  return address.label.split(",")[0];
}
