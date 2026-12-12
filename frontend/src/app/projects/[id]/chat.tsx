import { useEffect, useRef, useState } from "react";
import { LuArrowUp } from "react-icons/lu";
import { PROJECTS } from "@/lib/projects";
import type { Activity, AgentMessage } from "@/lib/types";
import { Source } from "../../source";
import { saveEmail, sendMessage, takeTurn, type Project, type Work } from "../../store";
import { ActivityList, LatestActivity } from "./activity-list";
import { EmailCard } from "./email-card";
import { QuestionCard } from "./question-card";

export function Chat({ project, work, activities }: { project: Project; work?: Work; activities: Activity[] }) {
  const { id, messages, report, jurisdiction } = project;
  const [draft, setDraft] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const last = messages[messages.length - 1];
  const working = work === "working";
  const error = work && work !== "working" ? work.error : null;
  // Research runs behind the questions. Scrolling for it would pull the homeowner away from them.
  const followed = working ? activities : null;
  // A reload can interrupt a turn, which leaves a message with no reply and nothing running.
  const unanswered = !working && jurisdiction && last.role === "homeowner";
  const asked = new Set(messages.map((m) => m.text));
  const askingThem = last.role === "agent" && last.questions.length > 0;
  const common =
    report && !working && !unanswered && !askingThem
      ? PROJECTS[project.type].commonQuestions.filter((q) => !asked.has(q))
      : [];

  useEffect(() => {
    const box = log.current;
    if (!box) return;
    // A long reply is read from its top, so bring the newest message's start into view.
    const newest = box.querySelector<HTMLElement>("[data-message]:last-of-type");
    box.scrollTop = followed || !newest ? box.scrollHeight : newest.offsetTop - 24;
  }, [messages.length, followed]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || working) return;
    sendMessage(id, draft);
    setDraft("");
  }

  return (
    <>
      <div ref={log} role="log" aria-label="Conversation" className="relative min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-8">
        <div className="space-y-5">
          {messages.map((m, i) =>
            m.role === "homeowner" ? (
              <div key={i} data-message className="flex justify-end">
                <p className="max-w-[min(85%,36rem)] rounded-xl bg-tint px-4 py-2.5 wrap-break-word whitespace-pre-line">
                  {m.text}
                </p>
              </div>
            ) : (
              <div key={i} data-message className="max-w-2xl">
                <AgentText message={m} />
                {m.email && <EmailCard draft={m.email} onSave={(email) => saveEmail(id, i, email)} />}
                {m.questions.length > 0 && i === messages.length - 1 && !working && (
                  <>
                    <LatestActivity activities={activities} />
                    <QuestionCard key={i} questions={m.questions} onAnswer={(text) => sendMessage(id, text)} />
                  </>
                )}
              </div>
            ),
          )}
          {working && <ActivityList activities={activities} />}
          {unanswered && (
            <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p>{error ?? "This message didn't get a reply."}</p>
              <button
                type="button"
                onClick={() => void takeTurn(id)}
                className="rounded-full bg-accent px-5 py-1.5 font-medium text-white hover:bg-accent-deep"
              >
                Try again
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 pt-2 pb-4 sm:px-8 sm:pb-6">
        {common.length > 0 && (
          <ul aria-label="Common questions" className="mb-3 flex flex-wrap gap-2">
            {common.map((q) => (
              <li key={q}>
                <button
                  type="button"
                  onClick={() => sendMessage(id, q)}
                  className="rounded-full bg-fill px-3.5 py-1.5 text-left text-sm hover:bg-line"
                >
                  {q}
                </button>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={send} className="flex items-end gap-2 rounded-3xl border border-muted/60 bg-white p-1.5 pl-5 has-[textarea:focus-visible]:border-accent has-[textarea:focus-visible]:ring-1 has-[textarea:focus-visible]:ring-accent">
          <label htmlFor="message" className="sr-only">
            Message
          </label>
          <textarea
            id="message"
            rows={1}
            maxLength={4000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Ask a question or change the plan"
            className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none bg-transparent py-1.5 placeholder:text-muted"
          />
          <button
            aria-label="Send"
            title="Send"
            disabled={!draft.trim() || working || !jurisdiction}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-lg text-white hover:bg-accent-deep disabled:bg-line disabled:text-muted"
          >
            <LuArrowUp aria-hidden />
          </button>
        </form>
      </div>
    </>
  );
}

function AgentText({ message }: { message: AgentMessage }) {
  return (
    <>
      <p className="wrap-break-word whitespace-pre-line">{message.text}</p>
      {message.facts.length > 0 && (
        <ul className="mt-4 space-y-3 rounded-lg border border-line px-4 py-3">
          {message.facts.map((fact, i) => (
            <li key={i}>
              {fact.text}
              <Source evidence={fact.evidence} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
