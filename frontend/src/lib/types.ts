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

/** A step's button. `target` is a URL to open, a number to call, or a request for the agent. */
export const stepActionSchema = z.object({
  kind: z.enum(["open", "call", "ask"]),
  label: z.string().max(60),
  target: z.string().max(2000),
});
export type StepAction = z.infer<typeof stepActionSchema>;

export const stepSchema = z.object({
  text: z.string().max(500),
  done: z.boolean(),
  action: stepActionSchema.optional(),
});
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

/** Outreach the homeowner can edit. Only they can send it. `to` is empty when no official page gives an address. */
export const emailSchema = z.object({
  to: z.string().max(320),
  subject: z.string().max(300),
  body: z.string().max(5000),
});
export type Email = z.infer<typeof emailSchema>;

export const messageSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("homeowner"), text: z.string().max(4000) }),
  z.object({
    role: z.literal("agent"),
    text: z.string(),
    facts: z.array(claimSchema),
    questions: z.array(questionSchema),
    email: emailSchema.optional(),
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

/** One piece of work, shown while it runs and replaced by its outcome. Later events with the same id update it. */
export type Activity = { id: string; text: string; detail?: string; state: "active" | "done" | "failed" };

/** Sent one per line while the first research runs. */
export type ResearchEvent =
  | { type: "activity"; activity: Activity }
  | { type: "research"; research: Research }
  | { type: "error"; error: string };

/** Sent one per line while the agent works on a reply. */
export type TurnEvent =
  | { type: "activity"; activity: Activity }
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
