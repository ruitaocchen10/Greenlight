import type { ProjectType, Question } from "./types.ts";

/** `known` spots an answer the homeowner already gave in their description, so we don't ask again. */
type ScopeQuestion = Pick<Question, "question" | "options" | "placeholder"> & { known?: RegExp };

const SIZE = /\d+\s*(?:feet|foot|ft|')?\s*(?:x|by|×)\s*\d+/i;
const HEIGHT = /\d+(?:\.\d+)?[\s-]*(?:feet|foot|ft|'|inches|in\b|")[\s-]*(?:tall|high|off)/i;

export const PROJECTS: Record<
  ProjectType,
  { label: string; scope: ScopeQuestion[]; commonQuestions: string[] }
> = {
  deck: {
    label: "Deck",
    scope: [
      { question: "About how big is the deck?", options: [], placeholder: "12 x 16 feet", known: SIZE },
      {
        question: "How high off the ground is it at its highest point?",
        options: [],
        placeholder: "4 feet",
        known: HEIGHT,
      },
      {
        question: "Is it attached to the house?",
        options: ["Attached", "Freestanding"],
        known: /attached|free[\s-]?standing/i,
      },
    ],
    commonQuestions: [
      "How close to the property line can I build?",
      "What changes if I make it freestanding?",
      "Which inspections will I need?",
    ],
  },
  garage: {
    label: "Garage or carport",
    scope: [
      {
        question: "Which are you building?",
        options: ["Detached garage", "Carport"],
        known: /garage|carport/i,
      },
      { question: "About how big is it?", options: [], placeholder: "20 x 20 feet", known: SIZE },
      { question: "Will it have electricity?", options: ["Yes", "No"], known: /electric|power|wiring|outlet/i },
    ],
    commonQuestions: [
      "How close to the property line can I build?",
      "Is there a size limit for my lot?",
      "Which inspections will I need?",
    ],
  },
  fence: {
    label: "Fence",
    scope: [
      { question: "How tall is the fence?", options: [], placeholder: "6 feet", known: HEIGHT },
      {
        question: "Where will it go?",
        options: ["Front yard", "Side or back yard", "Both"],
        known: /(?:front|back|side)\s?yard/i,
      },
      {
        question: "What is it made of?",
        options: [],
        placeholder: "Wood",
        known: /wood|vinyl|chain|metal|iron|brick|stone|aluminum/i,
      },
    ],
    commonQuestions: [
      "How tall can it be in the front yard?",
      "Can I build right on the property line?",
      "Are any materials not allowed?",
    ],
  },
  other: {
    label: "Project",
    scope: [
      { question: "About how big is it?", options: [], placeholder: "10 x 12 feet", known: SIZE },
      { question: "Is it attached to the house?", options: ["Attached", "Separate"], known: /attached|detached/i },
      { question: "Will it need wiring, plumbing or gas?", options: ["Yes", "No"], known: /electric|plumb|gas|wiring/i },
    ],
    commonQuestions: [
      "How close to the property line can I build?",
      "Which inspections will I need?",
      "What could get my application sent back?",
    ],
  },
};

export function scopeQuestions(type: ProjectType, description: string): Question[] {
  return PROJECTS[type].scope
    .filter((q) => !q.known?.test(description))
    .map(({ question, options, placeholder }) => ({ question, options, placeholder }));
}

/** Only deck, garage or carport, and fence are tested. Anything else is researched from the homeowner's words. */
export function detectType(description: string): ProjectType {
  if (/\bfenc(?:e|ing)\b/i.test(description)) return "fence";
  if (/\bdecks?\b/i.test(description)) return "deck";
  if (/\b(?:garage|carport)\b/i.test(description)) return "garage";
  return "other";
}

export function searchName(type: ProjectType, description: string): string {
  if (type === "garage") return "detached garage carport accessory structure";
  return type === "other" ? description.slice(0, 100) : type;
}
