"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MdHome } from "react-icons/md";
import { streetLine } from "@/lib/place";
import { ProjectIcon } from "./project-icon";
import { projectName, useStore } from "./store";

const item =
  "grid size-11 shrink-0 place-items-center rounded-xl text-2xl text-white/60 hover:text-white aria-[current=page]:bg-white/15 aria-[current=page]:text-lumber";

export function Rail() {
  const path = usePathname();
  const { projects } = useStore();
  // Newest first by creation, so icons don't jump around as projects change.
  const ordered = [...projects].sort((a, b) => b.createdAt - a.createdAt);
  return (
    <nav
      aria-label="Projects"
      className="flex shrink-0 items-center gap-2 overflow-auto px-3 py-1.5 sm:w-18 sm:flex-col sm:px-0 sm:py-5"
    >
      <Link href="/" aria-label="Home" title="Home" aria-current={path === "/" ? "page" : undefined} className={item}>
        <MdHome aria-hidden />
      </Link>
      {ordered.map((p) => {
        const label = `${projectName(p)}, ${streetLine(p.address)}`;
        const href = `/projects/${p.id}`;
        return (
          <Link
            key={p.id}
            href={href}
            aria-label={label}
            title={label}
            aria-current={path === href ? "page" : undefined}
            className={item}
          >
            <ProjectIcon type={p.type} />
          </Link>
        );
      })}
    </nav>
  );
}
