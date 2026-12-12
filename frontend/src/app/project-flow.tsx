"use client";

import { useRef, useState } from "react";
import { PROJECTS } from "@/lib/projects";
import type {
  AddressSuggestion,
  Answer,
  Jurisdiction,
  Page,
  PermitReport,
  ProjectInput,
  ProjectType,
  RuleQuestion,
} from "@/lib/types";
import { AddressField } from "./address-field";
import { JurisdictionSign } from "./jurisdiction-sign";
import { PermitReportView, Source } from "./permit-report";
import { post } from "./post";
import { QuestionField, readAnswers } from "./question-field";

type Step =
  | { name: "start" }
  | { name: "manual"; reason: string }
  | { name: "scope" }
  | { name: "working"; message: string }
  | { name: "rules"; project: ProjectInput; questions: RuleQuestion[] }
  | { name: "report"; report: PermitReport }
  | { name: "failed"; message: string; retry: () => void };

const primary =
  "rounded-md bg-sign px-6 py-3 font-bold text-white hover:bg-sign-deep disabled:cursor-not-allowed disabled:bg-line disabled:text-muted";
const messageOf = (error: unknown) => (error instanceof Error ? error.message : "This step failed. Try it again.");

export function ProjectFlow() {
  const [step, setStep] = useState<Step>({ name: "start" });
  const [address, setAddress] = useState<AddressSuggestion | null>(null);
  const [projectType, setProjectType] = useState<ProjectType | null>(null);
  const [jurisdiction, setJurisdiction] = useState<Jurisdiction | null>(null);
  const pages = useRef<Promise<Page[]> | null>(null);
  // Bumped when the homeowner starts over or corrects the place, so older replies are ignored.
  const run = useRef(0);
  // Groups one address search for Google's billing. Created on first use, not during render.
  const searchToken = useRef<string | null>(null);
  const getSessionToken = () => (searchToken.current ??= crypto.randomUUID());

  function startResearch(j: Jurisdiction, type: ProjectType) {
    const request = post<{ pages: Page[] }>("/api/research", { jurisdiction: j, projectType: type }).then(
      (data) => data.pages,
    );
    request.catch(() => {}); // Reported when the pages are needed.
    pages.current = request;
  }

  function govern(j: Jurisdiction, type: ProjectType) {
    run.current++;
    setJurisdiction(j);
    startResearch(j, type);
    setStep({ name: "scope" });
  }

  async function locate(place: AddressSuggestion, type: ProjectType) {
    const current = ++run.current;
    setStep({ name: "working", message: "Finding who governs this address" });
    try {
      const { jurisdiction: found } = await post<{ jurisdiction: Jurisdiction | null }>(
        "/api/jurisdiction",
        place.point ? { point: place.point } : { placeId: place.id, sessionToken: getSessionToken() },
      );
      if (current !== run.current) return;
      if (found) govern(found, type);
      else setStep({ name: "manual", reason: "We couldn't tell which city or county this address is in." });
    } catch {
      if (current !== run.current) return;
      setStep({ name: "manual", reason: "The boundary lookup isn't responding." });
    }
  }

  async function askRules(j: Jurisdiction, type: ProjectType, scope: Answer[]) {
    const current = run.current;
    setStep({ name: "working", message: `Reading ${j.name}'s permit pages` });
    try {
      const project: ProjectInput = {
        jurisdiction: j,
        projectType: type,
        scope,
        pages: (await pages.current) ?? [],
      };
      const { questions } = await post<{ questions: RuleQuestion[] }>("/api/questions", project);
      if (current !== run.current) return;
      if (questions.length) setStep({ name: "rules", project, questions });
      else await write(project, []);
    } catch (error) {
      if (current !== run.current) return;
      setStep({
        name: "failed",
        message: messageOf(error),
        retry: () => {
          startResearch(j, type);
          void askRules(j, type, scope);
        },
      });
    }
  }

  async function write(project: ProjectInput, ruleAnswers: Answer[]) {
    const current = run.current;
    setStep({ name: "working", message: "Writing your report and checking every quote" });
    try {
      const { report } = await post<{ report: PermitReport }>("/api/report", { ...project, ruleAnswers });
      if (current === run.current) setStep({ name: "report", report });
    } catch (error) {
      if (current !== run.current) return;
      setStep({ name: "failed", message: messageOf(error), retry: () => void write(project, ruleAnswers) });
    }
  }

  function startOver() {
    run.current++;
    pages.current = null;
    setJurisdiction(null);
    setAddress(null);
    setProjectType(null);
    searchToken.current = null;
    setStep({ name: "start" });
  }

  const scope = projectType ? PROJECTS[projectType].scope : [];

  return (
    <main className="mx-auto max-w-5xl px-4 py-4 sm:px-8 sm:py-8">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <p className="font-bold">Permit Path ATL</p>
        {step.name !== "start" && (
          <button type="button" onClick={startOver} className="underline underline-offset-2">
            Start over
          </button>
        )}
      </div>

      <header className="rounded-2xl bg-sign p-2 text-white">
        <div className="rounded-xl border-4 border-white px-5 py-8 sm:px-10 sm:py-10">
          {jurisdiction && address ? (
            <>
              <JurisdictionSign jurisdiction={jurisdiction} address={address.label} typed={address.typed ?? ""} />
              <p className="mt-4 flex flex-wrap gap-x-4 text-base">
                <span>{address.label}</span>
                {step.name !== "manual" && (
                  <button
                    type="button"
                    className="underline underline-offset-2"
                    onClick={() => {
                      run.current++;
                      setStep({ name: "manual", reason: "Tell us who governs your lot." });
                    }}
                  >
                    Not right?
                  </button>
                )}
              </p>
            </>
          ) : (
            <>
              <h1 className="max-w-3xl text-4xl leading-[1.05] font-extrabold text-balance sm:text-6xl">
                Find out what you need before you build
              </h1>
              <p className="mt-4 max-w-2xl text-xl">
                An Atlanta mailing address can be in Sandy Springs, Brookhaven or no city at all, and each has its own
                permit rules. We find yours.
              </p>
            </>
          )}
        </div>
      </header>

      <div className="py-10">
        {step.name === "start" && (
          <form
            className="max-w-2xl space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              if (address && projectType) void locate(address, projectType);
            }}
          >
            <AddressField getSessionToken={getSessionToken} selected={address} onSelect={setAddress} />
            <fieldset>
              <legend className="mb-2 font-bold">What are you building?</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {(Object.keys(PROJECTS) as ProjectType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={projectType === type}
                    onClick={() => setProjectType(type)}
                    className="rounded-md border-2 border-ink px-4 py-4 text-left font-bold aria-pressed:bg-sign aria-pressed:text-white"
                  >
                    {PROJECTS[type].label}
                  </button>
                ))}
              </div>
            </fieldset>
            <button className={primary} disabled={!address || !projectType}>
              Find my rules
            </button>
          </form>
        )}

        {step.name === "manual" && projectType && (
          <form
            className="max-w-2xl space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const kind = data.get("kind") === "county" ? "county" : "city";
              const typed = String(data.get("place")).trim();
              const name = kind === "county" && !/\b(county|parish|borough)$/i.test(typed) ? `${typed} County` : typed;
              govern(
                {
                  name,
                  kind,
                  county: kind === "county" ? name : null,
                  state: String(data.get("state")).toUpperCase(),
                  confirmed: false,
                },
                projectType,
              );
            }}
          >
            <div>
              <h2 className="text-2xl font-bold">{step.reason}</h2>
              <p className="mt-1">
                Look at your property tax bill. If it lists a city, choose that. If it lists only a county, your lot is
                unincorporated.
              </p>
            </div>
            <fieldset className="flex gap-6">
              <legend className="mb-2 font-bold">Who taxes your property?</legend>
              <label className="flex items-center gap-2">
                <input type="radio" name="kind" value="city" defaultChecked className="size-5 accent-sign" />A city
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="kind" value="county" className="size-5 accent-sign" />
                Only a county
              </label>
            </fieldset>
            <div className="flex gap-4">
              <label className="flex-1 font-bold">
                City or county name
                <input
                  name="place"
                  required
                  maxLength={80}
                  className="mt-2 w-full rounded-md border-2 border-ink px-4 py-3 font-normal"
                />
              </label>
              <label className="w-24 font-bold">
                State
                <input
                  name="state"
                  required
                  defaultValue="GA"
                  pattern="[A-Za-z]{2}"
                  title="Two-letter state code"
                  maxLength={2}
                  className="mt-2 w-full rounded-md border-2 border-ink px-4 py-3 font-normal uppercase"
                />
              </label>
            </div>
            <button className={primary}>Use this place</button>
          </form>
        )}

        {step.name === "scope" && jurisdiction && projectType && (
          <form
            className="space-y-8"
            onSubmit={(e) => {
              e.preventDefault();
              void askRules(
                jurisdiction,
                projectType,
                readAnswers(
                  e.currentTarget,
                  scope.map((q) => q.question),
                ),
              );
            }}
          >
            <div>
              <h2 className="text-3xl font-extrabold">Tell us about the {PROJECTS[projectType].label.toLowerCase()}</h2>
              <p className="mt-1">
                Skip anything you don&apos;t know. We&apos;re already reading {jurisdiction.name}&apos;s permit pages.
              </p>
            </div>
            {scope.map((q, i) => (
              <QuestionField key={q.question} name={`q${i}`} {...q} />
            ))}
            <button className={primary}>Continue</button>
          </form>
        )}

        {step.name === "working" && (
          <div role="status">
            <p className="text-2xl font-bold">{step.message}</p>
            <p className="mt-1 text-muted">This can take up to a minute. We read the official pages live.</p>
            <div aria-hidden className="mt-6 h-2 w-full max-w-md overflow-hidden rounded-full bg-line">
              <div className="h-full w-1/3 animate-pulse bg-sign motion-reduce:animate-none" />
            </div>
          </div>
        )}

        {step.name === "rules" && (
          <form
            className="space-y-10"
            onSubmit={(e) => {
              e.preventDefault();
              void write(
                step.project,
                readAnswers(
                  e.currentTarget,
                  step.questions.map((q) => q.question.slice(0, 500)),
                ),
              );
            }}
          >
            <div>
              <h2 className="text-3xl font-extrabold">{step.project.jurisdiction.name}&apos;s rules depend on this</h2>
              <p className="mt-1">Skip any you can&apos;t answer, and the report will cover each case.</p>
            </div>
            {step.questions.map((q, i) => (
              <QuestionField key={q.question} name={`q${i}`} question={q.question} options={q.options}>
                <div className="mb-3 max-w-2xl">
                  {q.reason}
                  <Source evidence={q.evidence} />
                </div>
              </QuestionField>
            ))}
            <button className={primary}>Write my report</button>
          </form>
        )}

        {step.name === "failed" && (
          <div role="alert" className="max-w-2xl">
            <p className="text-2xl font-bold">{step.message}</p>
            <button type="button" onClick={step.retry} className={`mt-4 ${primary}`}>
              Try again
            </button>
          </div>
        )}

        {step.name === "report" && jurisdiction && (
          <PermitReportView report={step.report} jurisdiction={jurisdiction} />
        )}
      </div>
    </main>
  );
}
