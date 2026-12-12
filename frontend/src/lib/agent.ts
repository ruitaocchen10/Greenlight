import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat, betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { ACTION_RULES, checkAction, draftActionSchema } from "./actions.ts";
import { activityLog, count } from "./activity.ts";
import { contactDetailsAppear, verifyQuote } from "./quotes.ts";
import { describeProject, renderPages, RULES, summarizeSlots, writeReport } from "./report.ts";
import { searchOfficialSite } from "./research.ts";
import type { AgentMessage, Message, Page, Step, Turn, TurnEvent } from "./types.ts";

const INSTRUCTIONS = `${RULES}

You are the homeowner's planning partner for one project. You talk in a chat beside their plan, which holds the permit report (permits needed, doing the work yourself, cost, what to submit, who to call) and a to-do list. The conversation lasts as long as the project does, so take one thing at a time instead of telling them everything at once.

Before there is a report:
- The app has already asked the basics. If a rule on the pages gives a different answer depending on up to three other details the homeowner would know, and you have not asked yet, ask them together in "questions", each with its reason and supporting quote.
- Otherwise call write_report. Do not hold a second round of questions first; the report states a condition for anything left unanswered.
- If they ask something else first, answer it.

Once there is a report:
- They can see the whole plan. After writing it, say what matters most in two or three sentences and what to decide or do next. Do not recite it.
- When they ask "what if", say what would be different and leave the plan alone. Ask whether to switch, using "questions".
- When they decide to change the project (its size, height, position, or whether it is attached), call write_report again with every detail, then say what changed.
- When the pages you have do not answer a question, call search_official_pages before saying you could not find it.
- Call set_steps when they want to add, change or reorder steps, or tell you they finished one. Keep the other steps as they are, and write new ones the same way: one task, one short sentence.

${ACTION_RULES}

You can draft an email to the permit office when they ask for one or when it would settle something we couldn't confirm. Put it in "email", not in the message. Write as the homeowner, briefly, and ask only what the pages leave open. The homeowner edits and sends it; you never send anything.

You can also help with planning that isn't about rules, such as what order to do things in, what to sketch, or what to ask a contractor. Offer that as a suggestion, never as a requirement.

If they ask how we know who governs the lot, answer from "How we know" below. If they say it is wrong, tell them to use "Not right?" under the project name.

Your reply has four parts:
- message: what you say, in plain text without markdown, usually under 80 words. Anything it says about local rules, fees, deadlines or contacts must come from "facts" in this same reply or from the current plan. If you could not confirm something, say so and point them to the permit office.
- facts: the rules this reply relies on that are not in the plan already, each with its exact quote. Empty when there are none.
- questions: what you need from them now, at most three, each with two to four short answers to pick from or none if they should type. Leave "Not sure" out; the app adds it. Use this instead of asking in the message. Empty most of the time.
- email: the draft, or null. "to" is the permit office's email exactly as an official page gives it, or empty if none does. Write {address} where the property address goes, and the app fills it in. End with [Your name].`;

const replySchema = z.object({
  message: z.string(),
  facts: z.array(z.object({ text: z.string(), quote: z.string(), pageId: z.number() })),
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()),
      rule: z
        .object({
          reason: z.string().describe("One sentence: what the rule is and why the answer matters"),
          quote: z.string(),
          pageId: z.number(),
        })
        .nullable()
        .describe("Null unless a local rule is the reason for asking"),
    }),
  ),
  email: z.object({ to: z.string(), subject: z.string(), body: z.string() }).nullable(),
});
type Draft = z.infer<typeof replySchema>;

/**
 * Drops whatever fails the quote check. `rejected` lists what was dropped, so the agent can fix it once.
 * `said` is what the homeowner has told us, since an email may carry their own phone number.
 */
export function checkReply(draft: Draft, pages: Page[], said = ""): { message: AgentMessage; rejected: string[] } {
  const rejected: string[] = [];
  const facts = draft.facts.flatMap((f) => {
    const evidence = verifyQuote(f.quote, f.pageId, pages);
    if (evidence && contactDetailsAppear(f.text, pages)) return [{ text: f.text, evidence }];
    rejected.push(f.text);
    return [];
  });
  const questions = draft.questions.slice(0, 3).map(({ question, options, rule }) => {
    const evidence = rule && verifyQuote(rule.quote, rule.pageId, pages);
    if (rule && !evidence) rejected.push(rule.reason);
    return {
      question: question.slice(0, 500),
      options: options.filter((o) => !/^(not sure|unsure|i don'?t know)/i.test(o.trim())),
      ...(rule && evidence ? { reason: rule.reason, evidence } : {}),
    };
  });
  if (!contactDetailsAppear(draft.message, pages)) rejected.push(draft.message);
  const email = draft.email && {
    to: draft.email.to.trim(),
    subject: draft.email.subject.slice(0, 300),
    body: draft.email.body.slice(0, 5000),
  };
  const addressed = !email?.to || (/^[^\s@]+@[^\s@]+$/.test(email.to) && contactDetailsAppear(email.to, pages));
  const sound =
    !email ||
    (addressed &&
      contactDetailsAppear(`${email.subject}\n${email.body}`, [
        ...pages,
        { id: 0, url: "", title: "", excerpted: false, text: said },
      ]));
  if (!sound) rejected.push(`The email to ${email.to || "the permit office"}`);
  return {
    message: { role: "agent", text: draft.message, facts, questions, ...(email && sound ? { email } : {}) },
    rejected,
  };
}

/** Shown in place of a message that may rest on something we discarded. */
function withoutUnconfirmed(message: AgentMessage): AgentMessage {
  return {
    ...message,
    text: message.facts.length
      ? "Here is what I could confirm. I left out the parts I couldn't match to an official page, so ask the permit office about anything missing."
      : "We couldn't confirm this. I found nothing on the official pages that settles it, so ask the permit office before you rely on an answer.",
  };
}

function toHistory(m: Message): Anthropic.Beta.BetaMessageParam {
  if (m.role === "homeowner") return { role: "user", content: m.text };
  const facts = m.facts.map((f) => `- ${f.text}`);
  const questions = m.questions.map((q) => `? ${q.question}${q.options.length ? ` (${q.options.join(" / ")})` : ""}`);
  const email = m.email ? [`Email draft to ${m.email.to || "(no address)"}: ${m.email.subject}\n${m.email.body}`] : [];
  return { role: "assistant", content: [m.text, ...facts, ...questions, ...email].join("\n") };
}

const renderSteps = (steps: Step[]) =>
  steps
    .map(({ done, text, action: a }) => `- [${done ? "x" : " "}] ${text}${a ? ` (button: ${a.kind} "${a.label}" ${a.target})` : ""}`)
    .join("\n");

/** One turn of the conversation. Emits progress and plan changes as they happen, then the reply. */
export async function runTurn(turn: Turn, emit: (event: TurnEvent) => void, signal: AbortSignal): Promise<void> {
  const { domain, ...project } = turn.project;
  const pages = [...project.pages];
  let { report, steps } = turn;

  const log = activityLog(emit);
  let thinking: ReturnType<typeof log.start> | null = null;
  const think = (text: string) => {
    thinking?.finish();
    thinking = log.start(text);
  };
  // Several tools can run at once. Claude picks up again when the last one finishes.
  let toolsRunning = 0;
  async function runTool(work: () => Promise<string>, next: () => string): Promise<string> {
    thinking?.finish();
    thinking = null;
    toolsRunning++;
    try {
      return await work();
    } finally {
      if (--toolsRunning === 0) think(next());
    }
  }

  const searchTool = betaZodTool({
    name: "search_official_pages",
    description: "Search the local government's own website live and read the pages found that you have not read yet.",
    inputSchema: z.object({ query: z.string().describe("A specific search, naming the place and the topic") }),
    run: async ({ query }) => {
      if (!domain) return "We could not identify this government's official website, so there is nothing to search.";
      let added: Page[] = [];
      return runTool(
        async () => {
          const found = await log.track(
            `Searching ${domain} for “${query}”`,
            () => searchOfficialSite(domain, query, pages),
            (read) => ({
              text: `Searched ${domain} for “${query}”`,
              detail: read.length
                ? `Read ${count(read.length, "new page")}: ${read.map((p) => p.title).join(", ")}`
                : "Found nothing new to read",
            }),
          );
          // Two searches can run at once, so number the pages as they are added.
          added = found.map((p, i) => ({ ...p, id: pages.length + i + 1 }));
          if (!added.length) return "No pages beyond the ones you already have.";
          pages.push(...added);
          emit({ type: "pages", pages: added });
          return renderPages(added);
        },
        () => (added.length ? "Checking what the new pages say" : "Working out what we can confirm"),
      );
    },
  });

  const reportTool = betaZodTool({
    name: "write_report",
    description:
      "Write or rewrite the permit report and to-do list from the official pages. Every answer is checked against its quote. Takes about a minute. Use it when you know enough to start, and again when the project changes.",
    inputSchema: z.object({
      details: z
        .array(z.object({ question: z.string(), answer: z.string().nullable() }))
        .describe("Every detail of the project so far, with null for anything asked and not answered"),
    }),
    run: ({ details }) =>
      runTool(
        async () => {
          const before = steps;
          const written = await writeReport({ ...project, pages }, details, log);
          report = written.report;
          steps = written.steps.map((step) => ({ ...step, done: before.some((s) => s.done && s.text === step.text) }));
          emit({ type: "report", report, steps });
          return `The plan now shows:\n\n${summarizeSlots(report.slots)}\n\nTo-do list:\n${renderSteps(steps)}${
            before.length
              ? `\n\nThis replaced the list below. Call set_steps now to bring back any step the homeowner asked for, and to tick new steps that cover ones they had finished.\n${renderSteps(before)}`
              : ""
          }`;
        },
        () => "Picking out what matters most in your plan",
      ),
  });

  const stepsTool = betaZodTool({
    name: "set_steps",
    description: "Replace the to-do list. Pass the whole list in order, including steps you are not changing.",
    inputSchema: z.object({ steps: z.array(z.object({ text: z.string(), done: z.boolean(), action: draftActionSchema })).max(20) }),
    run: (input) =>
      runTool(
        async () => {
          if (!input.steps.every((s) => contactDetailsAppear(s.text, pages))) {
            return "Not saved: a step contains a phone number or email that is not on any official page.";
          }
          steps = input.steps.map(({ text, done, action }) => ({
            text: text.slice(0, 500),
            done,
            action: checkAction(action, pages),
          }));
          emit({ type: "steps", steps });
          log.start("Updating your to-do list").finish({ text: "Updated your to-do list" });
          return "Saved.";
        },
        () => "Working on a reply",
      ),
  });

  const history = turn.messages.map(toHistory);
  const latest = history.pop()!;
  const said = turn.messages.flatMap((m) => (m.role === "homeowner" ? [m.text] : [])).join("\n");
  const plan = report
    ? `${summarizeSlots(report.slots)}\n\nTo-do list:\n${renderSteps(steps)}`
    : "No report yet.";

  think(
    !pages.length
      ? "Working out what we can tell you without any official pages"
      : report
        ? `Checking your plan and ${count(pages.length, "official page")}`
        : `Comparing your project with ${count(pages.length, "official page")}`,
  );
  const runner = new Anthropic().beta.messages.toolRunner(
    {
      model: "claude-opus-5-5",
      max_tokens: 16_000,
      max_iterations: 10,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [
        { type: "text", text: INSTRUCTIONS },
        // Pages are the bulk of every request and only ever grow, so later turns reuse them from the cache.
        {
          type: "text",
          text: `${describeProject(project)}\n\nOfficial pages read so far:\n\n${renderPages(pages) || "None. We found no official pages."}`,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [
        ...history,
        { role: "user", content: `<current_plan>\n${plan}\n</current_plan>\n\n${latest.content}` },
      ],
      tools: [searchTool, reportTool, stepsTool],
      output_config: { effort: "medium", format: betaZodOutputFormat(replySchema) },
    },
    { signal },
  );

  let corrected = false;
  for await (const reply of runner) {
    if (reply.stop_reason === "tool_use" || reply.stop_reason === "pause_turn") continue;
    const text = reply.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
    if (reply.stop_reason !== "end_turn") throw new Error(`Claude stopped early (${reply.stop_reason})`);

    const { message, rejected } = checkReply(replySchema.parse(JSON.parse(text)), pages, said);
    if (rejected.length && !corrected) {
      corrected = true;
      think("Rewriting a part that didn't match an official page");
      runner.pushMessages(
        { role: "assistant", content: reply.content },
        {
          role: "user",
          content: `Automatic check: the homeowner has not seen that reply, because these parts did not match an official page:\n${rejected.map((r) => `- ${r}`).join("\n")}\n\nWrite the whole reply again. Copy each quote exactly, or leave out what you cannot support. Do not mention this check.`,
        },
      );
      continue;
    }
    if (rejected.length) console.warn("Discarded after a second try:", rejected);
    emit({ type: "reply", message: rejected.length ? withoutUnconfirmed(message) : message });
    return;
  }
  throw new Error("The agent used every step without replying");
}
