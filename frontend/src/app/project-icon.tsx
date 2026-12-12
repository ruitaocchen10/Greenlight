import { MdDeck, MdFence, MdGarage, MdHandyman } from "react-icons/md";
import type { ProjectType } from "@/lib/types";

const ICONS = { deck: MdDeck, fence: MdFence, garage: MdGarage, other: MdHandyman };

export function ProjectIcon({ type, className }: { type: ProjectType; className?: string }) {
  const Icon = ICONS[type];
  return <Icon aria-hidden className={className} />;
}
