import { z } from "zod";
import { jsonRoute } from "@/lib/api";
import { research } from "@/lib/research";
import { jurisdictionSchema, projectTypeSchema } from "@/lib/types";

export const maxDuration = 120;

export const POST = jsonRoute(
  z.object({ jurisdiction: jurisdictionSchema, projectType: projectTypeSchema, description: z.string().max(1000) }),
  ({ jurisdiction, projectType, description }) => research(jurisdiction, projectType, description),
  ["TAVILY_API_KEY", "ANTHROPIC_API_KEY"],
);
