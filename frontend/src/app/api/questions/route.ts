import { jsonRoute } from "@/lib/api";
import { writeRuleQuestions } from "@/lib/report";
import { projectSchema } from "@/lib/types";

export const maxDuration = 120;

export const POST = jsonRoute(projectSchema, async (project) => ({
  questions: await writeRuleQuestions(project),
}));
