import { useRouter } from "next/navigation";
import { useState } from "react";
import { MdExpandMore } from "react-icons/md";
import { placeName } from "@/lib/place";
import type { Slot, SlotKey } from "@/lib/types";
import { Source } from "../../source";
import { deleteProject, toggleStep, type Project } from "../../store";

const QUESTIONS: [SlotKey, string][] = [
  ["permits", "Do you need a permit?"],
  ["diy", "Can you do the work yourself?"],
  ["cost", "What does it cost?"],
  ["bring", "What do you need to submit?"],
  ["contact", "Who do you call?"],
];

export function PlanPanel({ project }: { project: Project }) {
  const { report, steps, jurisdiction: j, research } = project;
  const done = steps.filter((s) => s.done).length;
  return (
    <div className="p-6">
      <h2 className="flex items-baseline justify-between font-display text-xl font-semibold">
        Your plan
        {steps.length > 0 && (
          <span className="font-sans text-base font-normal text-white/75">
            {done} of {steps.length} done
          </span>
        )}
      </h2>

      {steps.length > 0 ? (
        <ul className="mt-4 space-y-3">
          {steps.map((step, i) => (
            <li key={i}>
              <label className="flex gap-3">
                <input
                  type="checkbox"
                  checked={step.done}
                  onChange={() => toggleStep(project.id, i)}
                  className="mt-0.5 size-5 shrink-0 accent-lumber"
                />
                <span className={step.done ? "text-white/60 line-through" : ""}>{step.text}</span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-white/75">
          {j ? `Your steps appear here once we've matched the project to ${placeName(j)}'s rules.` : "Your steps appear here once we know who governs the lot."}
        </p>
      )}

      <h2 className="mt-8 font-display text-xl font-semibold">What the rules say</h2>
      <div className="mt-2">
        {j && (
          <Answer question="Who governs your lot?" headline={`${j.name}${j.kind === "city" && j.county ? `, in ${j.county}` : ""}`}>
            {j.confirmed ? (
              <p>
                From the{" "}
                <a
                  href="https://geocoding.geo.census.gov/geocoder/"
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2"
                >
                  US Census boundary lookup
                </a>
                .
              </p>
            ) : (
              <p>You told us this. We haven&apos;t confirmed it, so check your property tax bill.</p>
            )}
          </Answer>
        )}
        {QUESTIONS.map(([key, question]) =>
          report ? (
            <SlotAnswer key={key} question={question} slot={report.slots[key]} />
          ) : (
            <p key={key} className="border-t border-white/20 py-3 text-white/75">
              {question}
            </p>
          ),
        )}
      </div>

      {research && research.pages.length > 0 && (
        <details className="group border-t border-white/20 py-3">
          <summary className="flex list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            Read {research.pages.length} pages on {research.domain}
            <MdExpandMore aria-hidden className="shrink-0 text-2xl group-open:rotate-180" />
          </summary>
          <ul className="mt-2 space-y-1.5 text-sm">
            {research.pages.map((p) => (
              <li key={p.url}>
                <a href={p.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                  {p.title}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="border-t border-white/20 pt-4 text-sm text-white/75">
        {report && `Checked ${new Date(report.checkedAt).toLocaleDateString("en-US", { dateStyle: "long" })}. `}
        Rules and fees change, and the permit office has the final word.
      </p>
      <DeleteProject id={project.id} />
    </div>
  );
}

function Answer(props: { question: string; headline: React.ReactNode; children: React.ReactNode }) {
  return (
    <details className="group border-t border-white/20 py-3">
      <summary className="flex list-none items-start justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block text-sm text-white/75">{props.question}</span>
          <span className="block font-medium">{props.headline}</span>
        </span>
        <MdExpandMore aria-hidden className="mt-1 shrink-0 text-2xl group-open:rotate-180" />
      </summary>
      <div className="mt-3 text-[0.9375rem]">{props.children}</div>
    </details>
  );
}

function SlotAnswer({ question, slot }: { question: string; slot: Slot }) {
  if (!slot.claims.length) {
    return (
      <div className="border-t border-white/20 py-3">
        <p className="text-sm text-white/75">{question}</p>
        <p className="font-medium text-lumber">We couldn&apos;t confirm this. Ask the permit office.</p>
      </div>
    );
  }
  return (
    <Answer question={question} headline={slot.headline ?? slot.claims[0].text}>
      <ul className="space-y-3">
        {slot.claims.map((claim, i) => (
          <li key={i}>
            {claim.text}
            <Source evidence={claim.evidence} />
          </li>
        ))}
      </ul>
    </Answer>
  );
}

function DeleteProject({ id }: { id: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="mt-4 text-sm underline underline-offset-4">
        Delete project
      </button>
    );
  }
  return (
    <p className="mt-4 flex flex-wrap gap-x-4 text-sm">
      Delete this project and its chat?
      <button
        type="button"
        onClick={() => {
          router.push("/");
          deleteProject(id);
        }}
        className="font-semibold text-lumber underline underline-offset-4"
      >
        Delete
      </button>
      <button type="button" onClick={() => setAsking(false)} className="underline underline-offset-4">
        Keep
      </button>
    </p>
  );
}
