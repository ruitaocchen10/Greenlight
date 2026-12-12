import { z } from "zod";
import { jsonRoute } from "@/lib/api";
import { writeReport } from "@/lib/report";
import { answerSchema, projectSchema } from "@/lib/types";

export const maxDuration = 180;

export const POST = jsonRoute(
  projectSchema.extend({ ruleAnswers: z.array(answerSchema).max(3) }),
  async ({ ruleAnswers, ...project }) => ({ report: await writeReport(project, ruleAnswers) }),
);
