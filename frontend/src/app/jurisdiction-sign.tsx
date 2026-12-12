import type { Jurisdiction } from "@/lib/types";

/** "4362 Peachtree Rd NE, Atlanta, GA 30319" -> "Atlanta". Null unless a city comes before the state. */
function mailingCity(address: string): string | null {
  const city = address.match(/,\s*([^,\d]+?)\s*,\s*(?:[A-Za-z]{2}|Georgia)\b/)?.[1];
  return city ? city.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : null;
}

export function JurisdictionSign(props: { jurisdiction: Jurisdiction; address: string; typed: string }) {
  const { jurisdiction: j, address, typed } = props;
  // Google often relabels an address with its real city, so what the homeowner typed comes first.
  const mailing = mailingCity(typed) ?? mailingCity(address);
  const place = j.kind === "county" ? `unincorporated ${j.name}` : j.name;
  const surprising = j.confirmed && mailing && mailing.toLowerCase() !== j.name.toLowerCase();

  return (
    <>
      <p className="text-xl">{j.kind === "county" ? "Unincorporated" : "City limit"}</p>
      <h1 className="text-5xl leading-none font-extrabold text-balance sm:text-7xl">{j.name}</h1>
      <p className="mt-4 max-w-2xl text-xl">
        {!j.confirmed
          ? "You told us this. We haven't confirmed it, so check your property tax bill."
          : surprising
            ? `Your mailing address says ${mailing}, but your lot is in ${place}${
                j.kind === "city" && j.county ? `, ${j.county}` : ""
              }. Its rules are the ones that apply.`
            : `Your lot is in ${place}${j.kind === "city" && j.county ? `, ${j.county}` : ""}. Its rules are the ones that apply.`}
      </p>
    </>
  );
}
