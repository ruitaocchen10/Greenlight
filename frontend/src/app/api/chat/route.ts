import { runTurn } from "@/lib/agent";
import { describeError, jsonRoute } from "@/lib/api";
import { turnSchema, type TurnEvent } from "@/lib/types";

export const maxDuration = 300;

/** Streams one JSON event per line, because a turn that writes a report can take a minute or more. */
export const POST = jsonRoute(
  turnSchema,
  async (turn, request) => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const emit = (event: TurnEvent) => {
          if (!request.signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        };
        try {
          await runTurn(turn, emit, request.signal);
        } catch (error) {
          if (!request.signal.aborted) emit({ type: "error", error: describeError(error).error });
        }
        if (!request.signal.aborted) controller.close();
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
    });
  },
  ["TAVILY_API_KEY", "ANTHROPIC_API_KEY"],
);
