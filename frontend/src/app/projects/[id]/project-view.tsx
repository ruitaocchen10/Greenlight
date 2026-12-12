"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LuPanelRightClose, LuPanelRightOpen } from "react-icons/lu";
import { misleadingCity, placeName, streetLine } from "@/lib/place";
import { projectName, resumeProject, sendMessage, togglePlan, useStore } from "../../store";
import { Chat } from "./chat";
import { PlaceForm } from "./place-form";
import { PlanPanel } from "./plan-panel";

export function ProjectView({ id }: { id: string }) {
  const { loaded, projects, work, activities, planOpen } = useStore();
  const project = projects.find((p) => p.id === id);
  const [correcting, setCorrecting] = useState(false);
  const [tab, setTab] = useState<"chat" | "plan">("chat");

  useEffect(() => {
    if (loaded) resumeProject(id);
  }, [loaded, id]);

  if (!project) {
    return loaded ? (
      <main className="p-8">
        <h1 className="text-2xl">This project isn&apos;t in this browser</h1>
        <p className="mt-2">Projects are saved only in the browser you started them in.</p>
        <Link href="/" className="mt-4 inline-block underline underline-offset-4">
          Start a new project
        </Link>
      </main>
    ) : null;
  }

  const { jurisdiction: j } = project;
  const mailing = j && misleadingCity(j, project.address);
  const askPlace = correcting || Boolean(project.placeProblem);
  const done = project.steps.filter((s) => s.done).length;

  function ask(request: string) {
    setCorrecting(false);
    setTab("chat");
    sendMessage(id, request);
  }

  return (
    <main className="flex h-full flex-col lg:flex-row">
      {/* On phones the header stays put while the tabs swap what is under it. */}
      <section
        aria-label="Chat"
        className={`flex min-h-0 min-w-0 flex-col lg:flex-1 ${tab === "chat" ? "flex-1" : "shrink-0"}`}
      >
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-4 pb-2 sm:px-8 sm:pt-6">
          <div>
            <h1 className="text-2xl leading-tight tracking-tight">
              {projectName(project)} at {streetLine(project.address)}
            </h1>
            {j && (
              <p className="mt-1 flex flex-wrap items-baseline gap-x-3 text-muted">
                <span>
                  Governed by <strong className="font-medium text-ink">{placeName(j)}</strong>
                  {mailing && `, not ${mailing}`}
                  {!j.confirmed && " (not confirmed)"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCorrecting(true);
                    setTab("chat");
                  }}
                  className="text-accent-deep hover:underline"
                >
                  Not right?
                </button>
              </p>
            )}
          </div>
          <div role="group" aria-label="Show" className="flex rounded-lg bg-fill p-1 lg:hidden">
            {(["chat", "plan"] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tab === t}
                onClick={() => setTab(t)}
                className="rounded-md px-4 py-1 text-muted aria-pressed:bg-white aria-pressed:text-ink aria-pressed:shadow-sm"
              >
                {t === "chat" ? "Chat" : "Plan"}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-expanded={planOpen}
            aria-controls="plan"
            onClick={togglePlan}
            className="hidden items-center gap-2 rounded-full bg-fill px-3.5 py-1.5 text-sm hover:bg-line lg:flex"
          >
            {planOpen ? <LuPanelRightClose aria-hidden className="text-lg" /> : <LuPanelRightOpen aria-hidden className="text-lg" />}
            {planOpen ? "Hide plan" : "Show plan"}
            {!planOpen && project.steps.length > 0 && (
              <span className="text-muted">
                {done} of {project.steps.length} done
              </span>
            )}
          </button>
        </header>
        <div className={`min-h-0 flex-1 flex-col lg:flex ${tab === "chat" ? "flex" : "hidden"}`}>
          {askPlace ? (
            <PlaceForm
              project={project}
              onDone={() => setCorrecting(false)}
              onCancel={correcting ? () => setCorrecting(false) : undefined}
            />
          ) : (
            <Chat project={project} work={work[id]} activities={activities[id] ?? []} />
          )}
        </div>
      </section>
      <section
        id="plan"
        aria-label="Plan and rules"
        className={`min-h-0 flex-1 overflow-y-auto ${planOpen ? "lg:block" : "lg:hidden"} lg:w-88 lg:flex-none xl:w-105 ${tab === "plan" ? "block" : "hidden"}`}
      >
        <PlanPanel project={project} working={work[id] === "working"} onAsk={ask} />
      </section>
    </main>
  );
}
