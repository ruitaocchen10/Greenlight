import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

type ServerKey = "ANTHROPIC_API_KEY" | "TAVILY_API_KEY";

/** Validates the body, runs the handler, and turns failures into a message the homeowner can act on. */
export function jsonRoute<T extends z.ZodType>(
  schema: T,
  handler: (input: z.infer<T>) => Promise<unknown>,
  requiredKeys: ServerKey[] = [],
) {
  return async (request: Request): Promise<Response> => {
    const body = schema.safeParse(await request.json().catch(() => null));
    if (!body.success) return Response.json({ error: "That request was incomplete." }, { status: 400 });
    const missing = requiredKeys.filter((key) => !process.env[key]);
    if (missing.length) {
      return Response.json(
        { error: `This server is missing ${missing.join(" and ")}. Add it to frontend/.env.local and restart.` },
        { status: 500 },
      );
    }
    try {
      return Response.json(await handler(body.data));
    } catch (error) {
      console.error(error);
      if (error instanceof Anthropic.AuthenticationError) {
        return Response.json({ error: "The Claude API key is missing or wrong." }, { status: 500 });
      }
      if (error instanceof Anthropic.RateLimitError) {
        return Response.json({ error: "Too many requests right now. Wait a minute and try again." }, { status: 429 });
      }
      return Response.json({ error: "This step failed. Try it again." }, { status: 502 });
    }
  };
}
