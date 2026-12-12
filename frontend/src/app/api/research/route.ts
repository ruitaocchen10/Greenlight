import { z } from "zod";
import { jsonRoute } from "@/lib/api";
import { research } from "@/lib/research";
import { jurisdictionSchema, projectTypeSchema } from "@/lib/types";

export const maxDuration = 120;

export const POST = jsonRoute(
  z.object({ jurisdiction: jurisdictionSchema, projectType: projectTypeSchema }),
  async ({ jurisdiction, projectType }) => ({ pages: await research(jurisdiction, projectType) }),
  ["TAVILY_API_KEY", "ANTHROPIC_API_KEY"],
);
