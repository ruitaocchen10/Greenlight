import { z } from "zod";
import { officialLinks } from "./links.ts";
import { contactDetailsAppear } from "./quotes.ts";
import type { Page, StepAction } from "./types.ts";

/** What Claude proposes for a step's button. Nothing here reaches the homeowner until `checkAction` passes it. */
export const draftActionSchema = z
  .object({
    kind: z.enum(["open", "call", "ask"]),
    label: z.string().describe("The button's text: two to five words starting with a verb, such as 'Open the application'"),
    target: z
      .string()
      .describe(
        "open: the exact URL of an official link. call: the phone number alone. ask: the request sent to the planning agent, in the homeowner's words",
      ),
  })
  .nullable();

export const ACTION_RULES = `Each step has a button that gets it started in one click:
- open: an official page, form or portal the step needs. Use the form or portal itself over a page that mentions it.
- call: the permit office's phone number, when the step is to phone them.
- ask: something the planning agent can do in the chat right now, such as drafting an email to the permit office, listing what a site plan must show, or working out a fee. Write the request so it makes sense alone, for example "Draft an email asking the permit office whether my deck needs a zoning review."
The agent cannot submit an application, pay, book, draw plans or send anything, so never word a button as if it could. Use null when none of these would help.`;

const PHONE = /\(?\d{3}\)?[\s.-]?\d{3}[\s.-]\d{4}/;

/** Keeps a button only if its link or phone number really comes from an official page. */
export function checkAction(draft: z.infer<typeof draftActionSchema>, pages: Page[]): StepAction | undefined {
  if (!draft) return;
  const label = draft.label.trim().slice(0, 60);
  const target = draft.target.trim();
  if (!label || !target || !contactDetailsAppear(`${label}\n${target}`, pages)) return;
  if (draft.kind === "ask") return { kind: "ask", label, target: target.slice(0, 1000) };
  if (draft.kind === "call") {
    const phone = target.match(PHONE)?.[0];
    return phone ? { kind: "call", label: `Call ${phone}`, target: phone } : undefined;
  }
  if (!URL.canParse(target)) return;
  const { href } = new URL(target);
  return officialLinks(pages).some((link) => link.url === href) ? { kind: "open", label, target: href } : undefined;
}
