import { useRouter } from "next/navigation";
import { useState } from "react";
import type { IconType } from "react-icons";
import {
  LuChevronDown,
  LuExternalLink,
  LuFileCheck,
  LuFolderOpen,
  LuHammer,
  LuLandmark,
  LuMessageCircle,
  LuPhone,
  LuReceipt,
} from "react-icons/lu";
import { placeName } from "@/lib/place";
import type { Slot, SlotKey, Step, StepAction } from "@/lib/types";
import { Source } from "../../source";
import { deleteProject, helpWith, toggleStep, type Project } from "../../store";

const QUESTIONS: [SlotKey, string, IconType][] = [
  ["permits", "Do you need a permit?", LuFileCheck],
  ["diy", "Can you do the work yourself?", LuHammer],
  ["cost", "What does it cost?", LuReceipt],
  ["bring", "What do you need to submit?", LuFolderOpen],
  ["contact", "Who do you call?", LuPhone],
];

const card = "rounded-xl border border-line bg-white";

export function PlanPanel(props: { project: Project; working: boolean; onAsk: (request: string) => void }) {
  const { project, working, onAsk } = props;
  const { report, steps, jurisdiction: j, research } = project;
  const done = steps.filter((s) => s.done).length;
  const next = steps.findIndex((s) => !s.done);
  return (
    <div className="space-y-4 p-4 sm:px-8 lg:py-6 lg:pr-6 lg:pl-0">
      <section className={steps.length > 0 ? "" : `${card} p-5`}>
        <h2 className="flex items-baseline justify-between text-lg font-medium">
          Your plan
          {steps.length > 0 && (
            <span className="text-base font-normal text-muted">
              {done} of {steps.length} done
            </span>
          )}
        </h2>
        {steps.length > 0 && (
          <div aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-fill">
            <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out motion-reduce:transition-none" style={{ width: `${(done / steps.length) * 100}%` }} />
          </div>
        )}
        {steps.length > 0 ? (
          <ol className="mt-4 space-y-3">
            {steps.map((step, i) => (
              <StepCard
                key={i}
                step={step}
                next={i === next}
                working={working}
                onToggle={() => toggleStep(project.id, i)}
                onAsk={onAsk}
              />
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-muted">
            {j
              ? `Your steps appear here once we've matched the project to ${placeName(j)}'s rules.`
              : "Your steps appear here once we know who governs the lot."}
          </p>
        )}
      </section>

      <section className={`${card} divide-y divide-line overflow-hidden`}>
        <h2 className="px-5 pt-5 pb-3 text-lg font-medium">What the rules say</h2>
        {j && (
          <Rule
            icon={LuLandmark}
            question="Who governs your lot?"
            headline={`${j.name}${j.kind === "city" && j.county ? `, in ${j.county}` : ""}`}
          >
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
          </Rule>
        )}
        {QUESTIONS.map(([key, question, icon]) =>
          report ? (
            <SlotRule key={key} icon={icon} question={question} slot={report.slots[key]} whole={key === "contact"} />
          ) : (
            <div key={key} className={`${row} text-muted`}>
              <Icon of={icon} />
              {question}
            </div>
          ),
        )}
      </section>

      <div className={`${card} p-5 text-sm`}>
        {research && research.pages.length > 0 && (
          <details className="group mb-3 border-b border-line pb-3">
            <summary className="flex list-none items-center justify-between gap-3 text-base [&::-webkit-details-marker]:hidden">
              Read {research.pages.length} pages on {research.domain}
              <LuChevronDown aria-hidden className="shrink-0 text-lg text-muted group-open:rotate-180" />
            </summary>
            <ul className="mt-2 space-y-1.5">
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
        <p className="text-muted">
          {report && `Checked ${new Date(report.checkedAt).toLocaleDateString("en-US", { dateStyle: "long" })}. `}
          Rules and fees change, and the permit office has the final word.
        </p>
        <DeleteProject id={project.id} />
      </div>
    </div>
  );
}

/** One task and the button that starts it. The next one to do stands out, and finished ones shrink to their text. */
function StepCard(props: {
  step: Step;
  next: boolean;
  working: boolean;
  onToggle: () => void;
  onAsk: (request: string) => void;
}) {
  const { step, next, working, onToggle, onAsk } = props;
  const help = helpWith(step);
  const action = step.action ?? help;
  return (
    <li className={`rounded-xl border p-4 transition-colors duration-300 motion-reduce:transition-none ${next ? "border-accent bg-tint" : step.done ? "border-line bg-canvas" : "border-line bg-white"}`}>
      <label className="flex cursor-pointer gap-3">
        <input
          type="checkbox"
          checked={step.done}
          onChange={onToggle}
          className="mt-0.5 size-4.5 shrink-0 accent-accent"
        />
        <span className={`min-w-0 wrap-break-word ${step.done ? "text-muted line-through" : ""}`}>{step.text}</span>
      </label>
      {!step.done && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 pl-7.5 text-sm">
          <ActionButton action={action} primary={next} working={working} onAsk={onAsk} />
          {action.kind !== "ask" && (
            <button
              type="button"
              disabled={working}
              onClick={() => onAsk(help.target)}
              className="text-accent-deep enabled:hover:underline disabled:text-muted"
            >
              Help me
            </button>
          )}
        </div>
      )}
    </li>
  );
}

const ACTION_ICONS: Record<StepAction["kind"], IconType> = { open: LuExternalLink, call: LuPhone, ask: LuMessageCircle };

function ActionButton(props: {
  action: StepAction;
  primary: boolean;
  working: boolean;
  onAsk: (request: string) => void;
}) {
  const { action, primary, working, onAsk } = props;
  const Shape = ACTION_ICONS[action.kind];
  const look = `inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-left ${
    primary ? "bg-accent font-medium text-white hover:bg-accent-deep" : "bg-fill hover:bg-line"
  }`;
  const content = (
    <>
      <Shape aria-hidden className="shrink-0 text-base" />
      {action.label}
    </>
  );
  if (action.kind === "ask") {
    return (
      <button
        type="button"
        disabled={working}
        onClick={() => onAsk(action.target)}
        className={`${look} disabled:bg-line disabled:text-muted`}
      >
        {content}
      </button>
    );
  }
  return action.kind === "call" ? (
    <a href={`tel:${action.target.replace(/\D/g, "")}`} className={look}>
      {content}
    </a>
  ) : (
    <a href={action.target} target="_blank" rel="noreferrer" className={look}>
      {content}
    </a>
  );
}

const row = "flex gap-3 px-5 py-3";

function Icon({ of: Shape }: { of: IconType }) {
  return <Shape aria-hidden className="mt-0.5 shrink-0 text-lg text-muted" />;
}

function Rule(props: {
  icon: IconType;
  question: string;
  headline: React.ReactNode;
  /** Never cut the headline short, for a phone number the homeowner needs at a glance. */
  whole?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details className="group">
      <summary className={`${row} list-none -outline-offset-2 hover:bg-canvas [&::-webkit-details-marker]:hidden`}>
        <Icon of={props.icon} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-muted">{props.question}</span>
          <span className={`block leading-snug wrap-break-word ${props.whole ? "" : "not-group-open:line-clamp-3"}`}>
            {props.headline}
          </span>
        </span>
        <LuChevronDown aria-hidden className="mt-0.5 shrink-0 text-lg text-muted group-open:rotate-180" />
      </summary>
      {/* Lines up with the headline, past the icon. */}
      <div className="pr-5 pb-4 pl-12.5 text-[0.9375rem]">{props.children}</div>
    </details>
  );
}

function SlotRule(props: { icon: IconType; question: string; slot: Slot; whole: boolean }) {
  const { icon, question, slot, whole } = props;
  if (!slot.claims.length) {
    return (
      <div className={row}>
        <Icon of={icon} />
        <div>
          <p className="text-sm text-muted">{question}</p>
          <p className="leading-snug text-warn">We couldn&apos;t confirm this. Ask the permit office.</p>
        </div>
      </div>
    );
  }
  return (
    <Rule icon={icon} question={question} headline={slot.headline ?? slot.claims[0].text} whole={whole}>
      <ul className="space-y-3">
        {slot.claims.map((claim, i) => (
          <li key={i}>
            {claim.text}
            <Source evidence={claim.evidence} />
          </li>
        ))}
      </ul>
    </Rule>
  );
}

function DeleteProject({ id }: { id: string }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="mt-3 underline underline-offset-4">
        Delete project
      </button>
    );
  }
  return (
    <p className="mt-3 flex flex-wrap gap-x-4">
      Delete this project and its chat?
      <button
        type="button"
        onClick={() => {
          router.push("/");
          deleteProject(id);
        }}
        className="font-medium text-warn underline underline-offset-4"
      >
        Delete
      </button>
      <button type="button" onClick={() => setAsking(false)} className="underline underline-offset-4">
        Keep
      </button>
    </p>
  );
}
