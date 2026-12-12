"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LuHouse, LuPlus } from "react-icons/lu";
import { streetLine } from "@/lib/place";
import { ProjectIcon } from "./project-icon";
import { projectName, useStore } from "./store";

const row = "flex rounded-md px-2 py-2 hover:bg-fill aria-[current=page]:bg-fill";

/** On phones this is only a top bar, because the home page already lists the projects. */
export function Sidebar() {
  const path = usePathname();
  const { projects } = useStore();
  // Newest first by creation, so projects don't jump around as they change.
  const ordered = [...projects].sort((a, b) => b.createdAt - a.createdAt);
  return (
    <nav
      aria-label="Main"
      className="flex shrink-0 items-center justify-between border-b border-line bg-canvas px-4 py-2.5 md:w-60 md:flex-col md:items-stretch md:justify-start md:border-r md:border-b-0 md:px-2.5 md:py-4"
    >
      <Link href="/" className="text-lg font-medium md:px-2 md:pb-4">
        Permit Path
      </Link>
      <Link href="/" aria-current={path === "/" ? "page" : undefined} className={`${row} items-center gap-2.5 max-md:hidden`}>
        <LuHouse aria-hidden className="text-lg" />
        Home
      </Link>
      {ordered.length > 0 && (
        <div className="mt-3 min-h-0 flex-1 overflow-y-auto border-t border-line pt-3 max-md:hidden">
          <h2 className="px-2 pb-1.5 text-sm font-medium text-muted">Projects</h2>
          <ul className="space-y-0.5">
            {ordered.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/projects/${p.id}`}
                  aria-current={path === `/projects/${p.id}` ? "page" : undefined}
                  className={`${row} gap-2.5 -outline-offset-2 aria-[current=page]:font-medium`}
                >
                  <ProjectIcon type={p.type} className="mt-0.5 shrink-0 text-lg text-muted" />
                  <span className="min-w-0 leading-snug">
                    <span className="block truncate">{projectName(p)}</span>
                    <span className="block truncate text-sm font-normal text-muted">{streetLine(p.address)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {path !== "/" && (
        <Link
          href="/"
          className="flex items-center justify-center gap-2 rounded-full bg-fill px-4 py-1.5 hover:bg-line md:mt-auto md:py-2"
        >
          <LuPlus aria-hidden />
          New project
        </Link>
      )}
    </nav>
  );
}
