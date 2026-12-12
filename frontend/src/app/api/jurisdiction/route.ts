import { z } from "zod";
import { locatePlace } from "@/lib/address";
import { jsonRoute } from "@/lib/api";
import { lookupJurisdiction } from "@/lib/jurisdiction";

export const POST = jsonRoute(
  z.union([
    z.object({ point: z.object({ lat: z.number(), lng: z.number() }) }),
    z.object({ placeId: z.string().min(1).max(500), sessionToken: z.uuid() }),
  ]),
  async (input) => {
    const { lat, lng } =
      "point" in input ? input.point : await locatePlace(input.placeId, input.sessionToken);
    return { jurisdiction: await lookupJurisdiction(lat, lng) };
  },
);
