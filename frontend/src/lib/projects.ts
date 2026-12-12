import type { ProjectType } from "./types.ts";

export type ScopeQuestion = {
  question: string;
  placeholder?: string;
  options?: string[];
};

export const PROJECTS: Record<
  ProjectType,
  { label: string; searchName: string; scope: ScopeQuestion[] }
> = {
  deck: {
    label: "Deck",
    searchName: "deck",
    scope: [
      { question: "About how big is the deck?", placeholder: "12 x 16 feet" },
      { question: "How high off the ground is it at its highest point?", placeholder: "4 feet" },
      { question: "Is it attached to the house?", options: ["Attached", "Freestanding"] },
    ],
  },
  garage: {
    label: "Garage or carport",
    searchName: "detached garage carport accessory structure",
    scope: [
      { question: "Which are you building?", options: ["Detached garage", "Carport"] },
      { question: "About how big is it?", placeholder: "20 x 20 feet" },
      { question: "Will it have electricity?", options: ["Yes", "No"] },
    ],
  },
  fence: {
    label: "Fence",
    searchName: "fence",
    scope: [
      { question: "How tall is the fence?", placeholder: "6 feet" },
      { question: "Where will it go?", options: ["Front yard", "Side or back yard", "Both"] },
      { question: "What is it made of?", placeholder: "Wood" },
    ],
  },
};
