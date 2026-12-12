"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { misleadingCity, placeName, streetLine } from "@/lib/place";
import { projectName, resumeProject, useStore } from "../../store";
import { Chat } from "./chat";
import { PlaceForm } from "./place-form";
import { PlanPanel } from "./plan-panel";

export function ProjectView({ id }: { id: string }) {
  const { loaded, projects, work } = useStore();
  const project = projects.find((p) => p.id === id);
  const [correcting, setCorrecting] = useState(false);
  const [tab, setTab] = useState<"chat" | "plan">("chat");

  useEffect(() => {
    if (loaded) resumeProject(id);
  }, [loaded, id]);

  if (!project) {
    return loaded ? (
      <main className="p-8 text-white">
        <h1 className="font-display text-3xl font-semibold">This project isn&apos;t in this browser</h1>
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

  return (
    <main className="mx-auto flex h-full max-w-7xl flex-col gap-4 p-3 sm:p-5">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 px-2 pt-2 text-white">
        <div>
          <h1 className="font-display text-2xl leading-tight font-semibold sm:text-3xl">
            {projectName(project)} at {streetLine(project.address)}
          </h1>
          {j && (
            <p className="mt-1 text-lg">
              Governed by <strong>{placeName(j)}</strong>
              {mailing && `, not ${mailing}`}
              {!j.confirmed && " (not confirmed)"}
              <button
                type="button"
                onClick={() => setCorrecting(true)}
                className="ml-3 text-base underline underline-offset-4"
              >
                Not right?
              </button>
            </p>
          )}
        </div>
        <div role="group" aria-label="Show" className="flex rounded-full bg-black/40 p-1 lg:hidden">
          {(["chat", "plan"] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tab === t}
              onClick={() => setTab(t)}
              className="rounded-full px-4 py-1 font-medium aria-pressed:bg-white aria-pressed:text-ink"
            >
              {t === "chat" ? "Chat" : "Plan"}
            </button>
          ))}
        </div>
      </header>

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1fr_25rem]">
        <section
          aria-label="Chat"
          className={`min-h-0 flex-col overflow-hidden rounded-3xl bg-white/95 ${tab === "chat" ? "flex" : "hidden"} lg:flex`}
        >
          {askPlace ? (
            <PlaceForm
              project={project}
              onDone={() => setCorrecting(false)}
              onCancel={correcting ? () => setCorrecting(false) : undefined}
            />
          ) : (
            <Chat project={project} work={work[id]} />
          )}
        </section>
        <section
          aria-label="Plan"
          className={`min-h-0 overflow-y-auto rounded-3xl bg-shade text-white ${tab === "plan" ? "block" : "hidden"} lg:block`}
        >
          <PlanPanel project={project} />
        </section>
      </div>
    </main>
  );
}
