import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

type ServerKey = "ANTHROPIC_API_KEY" | "TAVILY_API_KEY";

/** Turns a failure into a message the homeowner can act on. */
export function describeError(error: unknown): { error: string; status: number } {
  console.error(error);
  if (error instanceof Anthropic.AuthenticationError) {
    return { error: "The Claude API key is missing or wrong.", status: 500 };
  }
  if (error instanceof Anthropic.RateLimitError) {
    return { error: "Too many requests right now. Wait a minute and try again.", status: 429 };
  }
  return { error: "This step failed. Try it again.", status: 502 };
}

/** Validates the body and checks keys. The handler may return a Response itself, to stream. */
export function jsonRoute<T extends z.ZodType>(
  schema: T,
  handler: (input: z.infer<T>, request: Request) => Promise<unknown>,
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
      const result = await handler(body.data, request);
      return result instanceof Response ? result : Response.json(result);
    } catch (error) {
      const { status, ...message } = describeError(error);
      return Response.json(message, { status });
    }
  };
}
