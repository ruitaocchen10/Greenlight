"use client";

import Link from "next/link";
import { streetLine } from "@/lib/place";
import { ProjectIcon } from "./project-icon";
import { projectName, statusOf, toggleStep, useStore, type Status } from "./store";

const TONES: Record<Status["tone"], string> = {
  working: "bg-white text-ink",
  waiting: "bg-lumber text-ink",
  ready: "bg-sage text-ink",
};

export function ProjectsOverview() {
  const { projects, work } = useStore();
  if (!projects.length) return null;
  const next = projects
    .map((project) => ({ project, index: project.steps.findIndex((s) => !s.done) }))
    .filter(({ index }) => index >= 0)
    .slice(0, 4);

  return (
    <div className="mt-8 grid gap-3 rounded-[2rem] border border-white/60 bg-white/20 p-3 backdrop-blur-md md:grid-cols-2">
      <section className="rounded-3xl bg-white/85 p-5">
        <h2 className="font-display text-xl font-semibold">Next up</h2>
        {next.length ? (
          <ul className="mt-3 space-y-4">
            {next.map(({ project, index }) => (
              <li key={project.id}>
                <label className="flex gap-3">
                  <input
                    type="checkbox"
                    checked={false}
                    onChange={() => toggleStep(project.id, index)}
                    className="mt-0.5 size-5 shrink-0 accent-sunset"
                  />
                  <span>
                    {project.steps[index].text}
                    <span className="block text-sm text-muted">
                      {projectName(project)}, {streetLine(project.address)}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-muted">
            {projects.some((p) => p.steps.length)
              ? "Every step is done. Open a project to plan what comes next."
              : "Your first step shows up here once a project has a plan."}
          </p>
        )}
      </section>
      <section className="rounded-3xl bg-shade p-5 text-white">
        <h2 className="border-b border-white/20 pb-3 font-display text-xl font-semibold">Your projects</h2>
        <ul className="mt-2">
          {projects.map((p) => {
            const status = statusOf(p, work[p.id]);
            return (
              <li key={p.id}>
                <Link href={`/projects/${p.id}`} className="-mx-2 flex items-center gap-3 rounded-xl p-2 hover:bg-white/10">
                  <ProjectIcon type={p.type} className="shrink-0 text-2xl text-lumber" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{projectName(p)}</span>
                    <span className="block truncate text-sm text-white/70">{streetLine(p.address)}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-3 py-0.5 text-sm font-medium ${TONES[status.tone]}`}>
                    {status.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
