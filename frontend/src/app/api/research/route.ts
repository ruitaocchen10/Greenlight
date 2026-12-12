import { z } from "zod";
import { activityLog } from "@/lib/activity";
import { jsonRoute, streamEvents } from "@/lib/api";
import { research } from "@/lib/research";
import { jurisdictionSchema, projectTypeSchema, type ResearchEvent } from "@/lib/types";

export const maxDuration = 120;

export const POST = jsonRoute(
  z.object({ jurisdiction: jurisdictionSchema, projectType: projectTypeSchema, description: z.string().max(1000) }),
  async ({ jurisdiction, projectType, description }, request) =>
    streamEvents<ResearchEvent>(request, async (emit) => {
      emit({ type: "research", research: await research(jurisdiction, projectType, description, activityLog(emit)) });
    }),
  ["TAVILY_API_KEY", "ANTHROPIC_API_KEY"],
);
