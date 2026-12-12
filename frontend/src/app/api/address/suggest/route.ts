import { z } from "zod";
import { suggestAddresses } from "@/lib/address";
import { jsonRoute } from "@/lib/api";

export const POST = jsonRoute(
  z.object({ input: z.string().min(4).max(200), sessionToken: z.uuid() }),
  async ({ input, sessionToken }) => ({ suggestions: await suggestAddresses(input, sessionToken) }),
);
