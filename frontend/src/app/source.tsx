import type { Evidence } from "@/lib/types";

/** The exact words from the official page, and a link to it. Inherits its colour, for light and dark panels. */
export function Source({ evidence }: { evidence: Evidence }) {
  return (
    <p className="mt-1 text-sm opacity-75">
      <q>{evidence.quote}</q>{" "}
      <a href={evidence.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
        {evidence.title}
      </a>
    </p>
  );
}
