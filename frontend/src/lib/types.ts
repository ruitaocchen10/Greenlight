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

export const projectTypeSchema = z.enum(["deck", "garage", "fence"]);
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

export const projectSchema = z.object({
  jurisdiction: jurisdictionSchema,
  projectType: projectTypeSchema,
  pages: z.array(pageSchema).max(14),
  scope: z.array(answerSchema).max(10),
});
export type ProjectInput = z.infer<typeof projectSchema>;

export type Evidence = { quote: string; url: string; title: string };

export type RuleQuestion = {
  question: string;
  reason: string;
  options: string[];
  evidence: Evidence;
};

export const SLOT_KEYS = ["permits", "diy", "cost", "bring", "contact"] as const;
export type SlotKey = (typeof SLOT_KEYS)[number];

export type Claim = { text: string; evidence: Evidence };

/** `headline` is null when part of the answer failed the quote check. No claims means Unconfirmed. */
export type Slot = { headline: string | null; claims: Claim[] };

export type PermitReport = {
  slots: Record<SlotKey, Slot>;
  nextSteps: string[];
  checkedAt: string;
};

export type AddressSuggestion = {
  id: string;
  label: string;
  /** What the homeowner had typed when they picked this. */
  typed?: string;
  /** Present when the provider already returned a map point. */
  point?: { lat: number; lng: number };
};
