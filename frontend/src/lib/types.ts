import { z } from "zod";

export const jurisdictionSchema = z.object({
  /** "Sandy Springs", or "DeKalb County" when the lot is unincorporated. */
  name: z.string().min(1).max(100),
  kind: z.enum(["city", "county"]),
  county: z.string().max(100).nullable(),
  state: z.string().length(2),
  /** False when the homeowner told us, rather than the Census lookup. */
  confirmed: z.boolean(),
});
export type Jurisdiction = z.infer<typeof jurisdictionSchema>;

export const projectTypeSchema = z.enum(["deck", "garage", "fence", "other"]);
export type ProjectType = z.infer<typeof projectTypeSchema>;

export const pageSchema = z.object({
  id: z.number().int(),
  url: z.url({ protocol: /^https?$/ }),
  title: z.string().max(500),
  text: z.string().max(40_000),
  /** True when the page was too long and only its relevant parts were kept. */
  excerpted: z.boolean(),
});
export type Page = z.infer<typeof pageSchema>;

/** A question and the homeowner's answer; null when skipped. */
export const answerSchema = z.object({
  question: z.string().max(500),
  answer: z.string().max(500).nullable(),
});
export type Answer = z.infer<typeof answerSchema>;

export const researchSchema = z.object({
  /** The Jurisdiction's official website, or null when we couldn't identify it. */
  domain: z.string().max(253).nullable(),
  pages: z.array(pageSchema).max(40),
});
export type Research = z.infer<typeof researchSchema>;

export const projectSchema = z.object({
  jurisdiction: jurisdictionSchema,
  projectType: projectTypeSchema,
  /** What the homeowner wants to build, in their own words. */
  description: z.string().max(1000),
  pages: z.array(pageSchema).max(40),
});
export type ProjectInput = z.infer<typeof projectSchema>;

export const evidenceSchema = z.object({ quote: z.string(), url: z.string(), title: z.string() });
export type Evidence = z.infer<typeof evidenceSchema>;

export const claimSchema = z.object({ text: z.string(), evidence: evidenceSchema });
export type Claim = z.infer<typeof claimSchema>;

export const SLOT_KEYS = ["permits", "diy", "cost", "bring", "contact"] as const;
export type SlotKey = (typeof SLOT_KEYS)[number];

/** `headline` is null when part of the answer failed the quote check. No claims means Unconfirmed. */
const slotSchema = z.object({ headline: z.string().nullable(), claims: z.array(claimSchema) });
export type Slot = z.infer<typeof slotSchema>;

export const reportSchema = z.object({
  slots: z.object({
    permits: slotSchema,
    diy: slotSchema,
    cost: slotSchema,
    bring: slotSchema,
    contact: slotSchema,
  }),
  checkedAt: z.string(),
});
export type PermitReport = z.infer<typeof reportSchema>;

export const stepSchema = z.object({ text: z.string().max(500), done: z.boolean() });
export type Step = z.infer<typeof stepSchema>;

/** A Scope Question or Rule Question. Rule Questions say why they matter and where that comes from. */
export const questionSchema = z.object({
  question: z.string().max(500),
  options: z.array(z.string()),
  placeholder: z.string().optional(),
  reason: z.string().optional(),
  evidence: evidenceSchema.optional(),
});
export type Question = z.infer<typeof questionSchema>;

export const messageSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("homeowner"), text: z.string().max(4000) }),
  z.object({
    role: z.literal("agent"),
    text: z.string(),
    facts: z.array(claimSchema),
    questions: z.array(questionSchema),
  }),
]);
export type Message = z.infer<typeof messageSchema>;
export type AgentMessage = Extract<Message, { role: "agent" }>;

export const turnSchema = z.object({
  project: projectSchema.extend({ domain: researchSchema.shape.domain }),
  report: reportSchema.nullable(),
  steps: z.array(stepSchema).max(40),
  messages: z.array(messageSchema).min(1).max(400),
});
export type Turn = z.infer<typeof turnSchema>;

/** Sent one per line while the agent works on a reply. */
export type TurnEvent =
  | { type: "activity"; text: string }
  | { type: "pages"; pages: Page[] }
  | { type: "report"; report: PermitReport; steps: Step[] }
  | { type: "steps"; steps: Step[] }
  | { type: "reply"; message: AgentMessage }
  | { type: "error"; error: string };

export type AddressSuggestion = {
  id: string;
  label: string;
  /** What the homeowner had typed when they picked this. */
  typed?: string;
  /** Present when the provider already returned a map point. */
  point?: { lat: number; lng: number };
};
