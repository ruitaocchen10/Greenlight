import type { Evidence, Jurisdiction, PermitReport, Slot, SlotKey } from "@/lib/types";

const QUESTIONS: [SlotKey, string][] = [
  ["permits", "Do you need a permit?"],
  ["diy", "Can you do the work yourself?"],
  ["cost", "What does it cost?"],
  ["bring", "What do you need to submit?"],
  ["contact", "Who do you call?"],
];

export function Source({ evidence }: { evidence: Evidence }) {
  return (
    <div className="mt-1 text-base text-muted">
      <q>{evidence.quote}</q>{" "}
      <a href={evidence.url} target="_blank" rel="noreferrer" className="text-sign underline underline-offset-2">
        {evidence.title}
      </a>
    </div>
  );
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-3 border-t border-line py-8 md:grid-cols-[15rem_1fr]">
      <h3 className="text-xl leading-tight font-bold">{title}</h3>
      <div className="max-w-2xl">{children}</div>
    </section>
  );
}

function SlotAnswer({ slot, place }: { slot: Slot; place: string }) {
  if (!slot.claims.length) {
    return (
      <p className="rounded-md bg-caution px-4 py-3">
        <strong>We couldn&apos;t confirm this.</strong> We found nothing on {place}&apos;s official pages that settles
        it. Ask the permit office before you rely on an answer.
      </p>
    );
  }
  return (
    <>
      {slot.headline && <p className="mb-4 text-2xl leading-snug font-bold">{slot.headline}</p>}
      <ul className="space-y-4">
        {slot.claims.map((claim, i) => (
          <li key={i}>
            {claim.text}
            <Source evidence={claim.evidence} />
          </li>
        ))}
      </ul>
    </>
  );
}

export function PermitReportView({ report, jurisdiction: j }: { report: PermitReport; jurisdiction: Jurisdiction }) {
  return (
    <article>
      <h2 className="mb-6 text-3xl font-extrabold">Your permit report</h2>
      <Row title="Who governs your lot?">
        <p className="text-2xl leading-snug font-bold">
          {j.name}
          {j.kind === "city" && j.county ? `, in ${j.county}` : ""}
        </p>
        <p className="mt-1 text-base text-muted">
          {j.confirmed ? (
            <>
              From the{" "}
              <a
                href="https://geocoding.geo.census.gov/geocoder/"
                target="_blank"
                rel="noreferrer"
                className="text-sign underline underline-offset-2"
              >
                US Census boundary lookup
              </a>
            </>
          ) : (
            "You told us this. We haven't confirmed it."
          )}
        </p>
      </Row>
      {QUESTIONS.map(([key, title]) => (
        <Row key={key} title={title}>
          <SlotAnswer slot={report.slots[key]} place={j.name} />
        </Row>
      ))}
      <Row title="What to do next">
        <ol className="list-decimal space-y-3 pl-6 marker:font-bold">
          {report.nextSteps.map((step, i) => (
            <li key={i} className="pl-1">
              {step}
            </li>
          ))}
        </ol>
      </Row>
      <p className="border-t border-line pt-6 text-base text-muted">
        Checked {new Date(report.checkedAt).toLocaleDateString("en-US", { dateStyle: "long" })}. Rules and fees change,
        and the permit office has the final word.
      </p>
    </article>
  );
}
