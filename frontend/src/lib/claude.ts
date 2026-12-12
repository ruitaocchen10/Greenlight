import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/** One structured request to Claude. Throws if Claude declines or the reply is cut off. */
export async function askClaude<T extends z.ZodType>(options: {
  schema: T;
  system: string;
  prompt: string;
  effort: "low" | "medium" | "high";
}): Promise<z.infer<T>> {
  const client = new Anthropic();
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16_000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: options.system,
    messages: [{ role: "user", content: options.prompt }],
    output_config: { effort: options.effort, format: betaZodOutputFormat(options.schema) },
  });
  if (!response.parsed_output) {
    throw new Error(`Claude returned no usable answer (stop reason: ${response.stop_reason})`);
  }
  return response.parsed_output;
}
