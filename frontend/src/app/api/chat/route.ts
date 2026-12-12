import { runTurn } from "@/lib/agent";
import { jsonRoute, streamEvents } from "@/lib/api";
import { turnSchema, type TurnEvent } from "@/lib/types";

export const maxDuration = 300;

export const POST = jsonRoute(
  turnSchema,
  async (turn, request) => streamEvents<TurnEvent>(request, (emit) => runTurn(turn, emit, request.signal)),
  ["TAVILY_API_KEY", "ANTHROPIC_API_KEY"],
);
