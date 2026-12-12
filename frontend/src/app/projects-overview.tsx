"use client";

import Link from "next/link";
import { streetLine } from "@/lib/place";
import { ProjectIcon } from "./project-icon";
import { projectName, statusOf, toggleStep, useStore, type Status } from "./store";

const TONES: Record<Status["tone"], string> = {
  working: "bg-tint text-accent-deep",
  waiting: "bg-[#fdf0e1] text-warn",
  ready: "bg-[#e5f4ec] text-good",
};

export function ProjectsOverview() {
  const { projects, work } = useStore();
  if (!projects.length) return null;
  const next = projects
    .map((project) => ({ project, index: project.steps.findIndex((s) => !s.done) }))
    .filter(({ index }) => index >= 0)
    .slice(0, 4);

  return (
    <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
      <section className="rounded-xl border border-line bg-white p-5">
        <h2 className="text-lg font-medium">Next up</h2>
        {next.length ? (
          <ul className="mt-3 space-y-4">
            {next.map(({ project, index }) => (
              <li key={project.id}>
                <label className="flex gap-3">
                  <input
                    type="checkbox"
                    checked={false}
                    onChange={() => toggleStep(project.id, index)}
                    className="mt-0.5 size-5 shrink-0 accent-accent"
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
      <section className="rounded-xl border border-line bg-white p-5">
        <h2 className="text-lg font-medium">Your projects</h2>
        <ul className="mt-2">
          {projects.map((p) => {
            const status = statusOf(p, work[p.id]);
            return (
              <li key={p.id}>
                <Link href={`/projects/${p.id}`} className="-mx-2 flex items-center gap-3 rounded-md p-2 hover:bg-fill">
                  <ProjectIcon type={p.type} className="shrink-0 text-xl text-muted" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{projectName(p)}</span>
                    <span className="block truncate text-sm text-muted">{streetLine(p.address)}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm ${TONES[status.tone]}`}>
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
