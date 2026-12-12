"use client";

import { useSyncExternalStore } from "react";
import { misleadingCity, placeName } from "@/lib/place";
import { PROJECTS, scopeQuestions } from "@/lib/projects";
import type {
  Activity,
  AddressSuggestion,
  AgentMessage,
  Email,
  Jurisdiction,
  Message,
  PermitReport,
  ProjectType,
  Research,
  ResearchEvent,
  Step,
  StepAction,
  Turn,
  TurnEvent,
} from "@/lib/types";
import { post, postStream } from "./post";

export type Project = {
  id: string;
  createdAt: number;
  updatedAt: number;
  address: AddressSuggestion;
  type: ProjectType;
  description: string;
  jurisdiction: Jurisdiction | null;
  /** Why we need the homeowner to tell us the place, when the lookup couldn't. */
  placeProblem: string | null;
  research: Research | null;
  report: PermitReport | null;
  steps: Step[];
  messages: Message[];
};

/** "working" while the homeowner waits on us. Research behind the Scope Questions doesn't count. */
export type Work = "working" | { error: string };
type State = {
  loaded: boolean;
  projects: Project[];
  // Neither is saved, so a reload never shows work that has stopped.
  work: Record<string, Work | undefined>;
  activities: Record<string, Activity[] | undefined>;
  /** Whether wide screens show the plan beside the chat. Phones use tabs instead. */
  planOpen: boolean;
};

const EMPTY: State = { loaded: false, projects: [], work: {}, activities: {}, planOpen: true };
let state = EMPTY;
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export function useStore(): State {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      void load();
      return () => listeners.delete(listener);
    },
    () => state,
    () => EMPTY,
  );
}

// Projects hold the text of every page read, which is too much for localStorage.
let database: Promise<IDBDatabase> | undefined;
function open(): Promise<IDBDatabase> {
  return (database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("permit-path", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("projects", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));
}

async function write(change: (projects: IDBObjectStore) => void) {
  try {
    change((await open()).transaction("projects", "readwrite").objectStore("projects"));
  } catch (error) {
    console.error("This browser isn't saving projects", error);
  }
}

let loading: Promise<void> | undefined;
function load(): Promise<void> {
  return (loading ??= (async () => {
    let saved: Project[] = [];
    try {
      const db = await open();
      saved = await new Promise((resolve, reject) => {
        const request = db.transaction("projects").objectStore("projects").getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error("Saved projects could not be read", error);
    }
    const started = new Set(state.projects.map((p) => p.id));
    set({ loaded: true, projects: byRecent([...state.projects, ...saved.filter((p) => !started.has(p.id))]) });
  })());
}

const byRecent = (projects: Project[]) => [...projects].sort((a, b) => b.updatedAt - a.updatedAt);
const find = (id: string) => state.projects.find((p) => p.id === id);

function update(id: string, change: (project: Project) => Partial<Project>) {
  const current = find(id);
  if (!current) return;
  const next = { ...current, ...change(current), updatedAt: Date.now() };
  set({ projects: byRecent(state.projects.map((p) => (p.id === id ? next : p))) });
  void write((projects) => projects.put(next));
}

const setWork = (id: string, work: Work | undefined) => set({ work: { ...state.work, [id]: work } });
const setActivities = (id: string, list: Activity[]) => set({ activities: { ...state.activities, [id]: list } });
function showActivity(id: string, activity: Activity) {
  const list = state.activities[id] ?? [];
  const known = list.some((a) => a.id === activity.id);
  setActivities(id, known ? list.map((a) => (a.id === activity.id ? activity : a)) : [...list, activity]);
}
const messageOf = (error: unknown) => (error instanceof Error ? error.message : "This step failed. Try it again.");
const say = (text: string, questions: AgentMessage["questions"] = []): AgentMessage => ({
  role: "agent",
  text,
  facts: [],
  questions,
});

export function createProject(input: {
  address: AddressSuggestion;
  type: ProjectType;
  description: string;
  sessionToken: string;
}): string {
  const { address, type, description, sessionToken } = input;
  const now = Date.now();
  const project: Project = {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    address,
    type,
    description,
    jurisdiction: null,
    placeProblem: null,
    research: null,
    report: null,
    steps: [],
    messages: [
      { role: "homeowner", text: description || `I want to build a ${PROJECTS[type].label.toLowerCase()}.` },
    ],
  };
  set({ projects: [project, ...state.projects] });
  void write((projects) => projects.put(project));
  void locate(project.id, sessionToken);
  return project.id;
}

export function deleteProject(id: string) {
  stop(id);
  set({ projects: state.projects.filter((p) => p.id !== id) });
  void write((projects) => projects.delete(id));
}

/** Picks up whatever a reload interrupted. */
export function resumeProject(id: string) {
  const project = find(id);
  if (!project || state.work[id]) return;
  if (project.jurisdiction) void researchFor(id).catch(() => {}); // Reported when the pages are needed.
  else if (!project.placeProblem) void locate(id, crypto.randomUUID());
}

async function locate(id: string, sessionToken: string) {
  const { address } = find(id)!;
  setWork(id, "working");
  setActivities(id, [
    {
      id: "locate",
      text: "Looking up your lot on the US Census boundary map",
      detail: "To see which city or county governs it",
      state: "active",
    },
  ]);
  let found: Jurisdiction | null = null;
  let problem = "We couldn't tell which city or county this address is in.";
  try {
    ({ jurisdiction: found } = await post<{ jurisdiction: Jurisdiction | null }>(
      "/api/jurisdiction",
      address.point ? { point: address.point } : { placeId: address.id, sessionToken },
    ));
  } catch {
    problem = "The boundary lookup isn't responding.";
  }
  if (find(id)?.jurisdiction) return; // The homeowner told us first.
  setWork(id, undefined);
  setActivities(id, []);
  if (found) govern(id, found);
  else update(id, () => ({ placeProblem: problem }));
}

/** Sets or corrects the Jurisdiction. Everything found for a previous one is dropped. */
export function govern(id: string, jurisdiction: Jurisdiction) {
  const project = find(id);
  if (!project) return;
  stop(id);
  const place = placeName(jurisdiction);
  const answered = project.messages.filter((m) => m.role === "homeowner").length > 1;
  const fresh = { jurisdiction, placeProblem: null, research: null, report: null, steps: [] };

  if (answered) {
    update(id, (p) => ({
      ...fresh,
      messages: [...p.messages, { role: "homeowner", text: `My lot is actually in ${place}. Start again with its rules.` }],
    }));
    void takeTurn(id);
    return;
  }
  const mailing = misleadingCity(jurisdiction, project.address);
  const governs = !jurisdiction.confirmed
    ? `You told us your lot is in ${place}. We haven't confirmed that, so check it against your property tax bill.`
    : mailing
      ? `Your mailing address says ${mailing}, but your lot is in ${place}, so its rules are the ones that apply.`
      : `Your lot is in ${place}, so its rules are the ones that apply.`;
  const questions = scopeQuestions(project.type, project.description);
  update(id, (p) => ({
    ...fresh,
    messages: [
      p.messages[0],
      say(
        `${governs} I'm reading its permit pages now.${questions.length ? " While I do, tell me what you know so far. You can skip anything." : ""}`,
        questions,
      ),
    ],
  }));
  if (questions.length) void researchFor(id).catch(() => {}); // Reported when the pages are needed.
  else void takeTurn(id);
}

const researching = new Map<string, Promise<Research>>();
const running = new Map<string, AbortController>();

function stop(id: string) {
  running.get(id)?.abort();
  running.delete(id);
  researching.delete(id);
  setWork(id, undefined);
  setActivities(id, []);
}

function researchFor(id: string): Promise<Research> {
  const project = find(id)!;
  if (project.research) return Promise.resolve(project.research);
  const underway = researching.get(id);
  if (underway) return underway;
  const request = (async () => {
    let research: Research | undefined;
    await postStream<ResearchEvent>(
      "/api/research",
      { jurisdiction: project.jurisdiction, projectType: project.type, description: project.description },
      undefined,
      (event) => {
        if (event.type === "activity" && researching.get(id) === request) showActivity(id, event.activity);
        if (event.type === "error") throw new Error(event.error);
        if (event.type === "research") research = event.research;
      },
    );
    if (!research) throw new Error("The search was cut off. Try it again.");
    return research;
  })();
  researching.set(id, request);
  request
    .then((research) => {
      if (researching.get(id) === request) update(id, () => ({ research }));
    })
    .catch(() => {
      if (researching.get(id) === request) setActivities(id, []);
    })
    .finally(() => {
      if (researching.get(id) === request) researching.delete(id);
    });
  return request;
}

export function sendMessage(id: string, text: string) {
  if (!text.trim() || state.work[id] === "working") return;
  update(id, (p) => ({ messages: [...p.messages, { role: "homeowner", text: text.trim().slice(0, 4000) }] }));
  void takeTurn(id);
}

/** Asks the agent to answer the last message. Also the retry after a failure or a reload. */
export async function takeTurn(id: string) {
  const controller = new AbortController();
  running.get(id)?.abort();
  running.set(id, controller);
  const { jurisdiction } = find(id)!;
  if (!jurisdiction) return;
  const current = () => running.get(id) === controller;

  try {
    setWork(id, "working");
    await researchFor(id);
    if (!current()) return;
    const project = find(id)!;
    const turn: Turn = {
      project: {
        jurisdiction,
        projectType: project.type,
        description: project.description,
        domain: project.research?.domain ?? null,
        pages: project.research?.pages ?? [],
      },
      report: project.report,
      steps: project.steps,
      messages: project.messages,
    };
    let replied = false;
    await postStream<TurnEvent>("/api/chat", turn, controller.signal, (event) => {
      if (!current()) return;
      if (event.type === "activity") showActivity(id, event.activity);
      if (event.type === "pages") {
        update(id, ({ research }) => ({
          research: research && { ...research, pages: [...research.pages, ...event.pages].slice(0, 40) },
        }));
      }
      if (event.type === "report") update(id, () => ({ report: event.report, steps: event.steps }));
      if (event.type === "steps") update(id, () => ({ steps: event.steps }));
      if (event.type === "error") throw new Error(event.error);
      if (event.type === "reply") {
        replied = true;
        // Together, so the reply takes the place of the activity list in one paint.
        update(id, (p) => ({ messages: [...p.messages, fillAddress(event.message, p.address.label)] }));
        setWork(id, undefined);
        setActivities(id, []);
      }
    });
    if (!current()) return;
    if (!replied) throw new Error("The reply was cut off. Try it again.");
  } catch (error) {
    if (!current()) return;
    setWork(id, { error: messageOf(error) });
    setActivities(id, []);
  } finally {
    if (current()) running.delete(id);
  }
}

function fillAddress(message: AgentMessage, address: string): AgentMessage {
  if (!message.email) return message;
  const fill = (text: string) => text.replaceAll("{address}", address);
  return { ...message, email: { ...message.email, subject: fill(message.email.subject), body: fill(message.email.body) } };
}

/** Keeps the homeowner's edits, which the agent also sees on its next turn. */
export function saveEmail(id: string, index: number, email: Email) {
  update(id, (p) => ({ messages: p.messages.map((m, i) => (i === index && m.role === "agent" ? { ...m, email } : m)) }));
}

/** The agent can always help, whatever the step. Also covers plans saved before steps had buttons. */
export const helpWith = (step: Step): StepAction => ({
  kind: "ask",
  label: "Help me with this",
  target: `Help me with this step: ${step.text}`,
});

export const togglePlan = () => set({ planOpen: !state.planOpen });

export function toggleStep(id: string, index: number) {
  update(id, (p) => ({ steps: p.steps.map((s, i) => (i === index ? { ...s, done: !s.done } : s)) }));
}

export function projectName(project: Project): string {
  const words = project.description.split(/\s+/);
  const name =
    project.type === "other"
      ? words.slice(0, 5).join(" ") + (words.length > 5 ? "…" : "")
      : PROJECTS[project.type].label;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export type Status = { label: string; tone: "working" | "waiting" | "ready" };

export function statusOf(project: Project, work: Work | undefined): Status {
  const done = project.steps.filter((s) => s.done).length;
  if (work === "working") return { label: "Working", tone: "working" };
  if (!project.report) return { label: "Needs your answer", tone: "waiting" };
  if (done && done === project.steps.length) return { label: "All steps done", tone: "ready" };
  return { label: done ? `${done} of ${project.steps.length} done` : "Plan ready", tone: "ready" };
}
