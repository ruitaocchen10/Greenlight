import { useEffect, useRef, useState } from "react";
import { MdSend } from "react-icons/md";
import { PROJECTS } from "@/lib/projects";
import type { AgentMessage } from "@/lib/types";
import { Source } from "../../source";
import { sendMessage, takeTurn, type Project } from "../../store";
import { QuestionCard } from "./question-card";

export function Chat({ project, work }: { project: Project; work?: { activity: string } | { error: string } }) {
  const { id, messages, report, jurisdiction } = project;
  const [draft, setDraft] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const last = messages[messages.length - 1];
  const activity = work && "activity" in work ? work.activity : null;
  const error = work && "error" in work ? work.error : null;
  // A reload can interrupt a turn, which leaves a message with no reply and nothing running.
  const unanswered = !activity && jurisdiction && last.role === "homeowner";
  const asked = new Set(messages.map((m) => m.text));
  const common = report && !activity && !unanswered ? PROJECTS[project.type].commonQuestions.filter((q) => !asked.has(q)) : [];

  useEffect(() => {
    const box = log.current;
    if (!box) return;
    // A long reply is read from its top, so bring the newest message's start into view.
    const newest = box.querySelector<HTMLElement>("[data-message]:last-of-type");
    box.scrollTop = activity || !newest ? box.scrollHeight : newest.offsetTop - 24;
  }, [messages.length, activity]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || activity) return;
    sendMessage(id, draft);
    setDraft("");
  }

  return (
    <>
      <div ref={log} role="log" aria-label="Conversation" className="relative min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8">
        <div className="mx-auto max-w-2xl space-y-6">
          {messages.map((m, i) =>
            m.role === "homeowner" ? (
              <div key={i} data-message className="flex justify-end">
                <p className="max-w-[85%] rounded-3xl rounded-br-md bg-sunset px-5 py-3 wrap-break-word whitespace-pre-line text-white">
                  {m.text}
                </p>
              </div>
            ) : (
              <div key={i} data-message>
                <AgentText message={m} />
                {m.questions.length > 0 && i === messages.length - 1 && !activity && (
                  <QuestionCard key={i} questions={m.questions} onAnswer={(text) => sendMessage(id, text)} />
                )}
              </div>
            ),
          )}
          {activity && (
            <p role="status" className="flex items-center gap-3 text-muted">
              <span
                aria-hidden
                className="size-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-sunset motion-reduce:animate-none"
              />
              {activity}
            </p>
          )}
          {unanswered && (
            <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p>{error ?? "This message didn't get a reply."}</p>
              <button
                type="button"
                onClick={() => void takeTurn(id)}
                className="rounded-full bg-sunset px-5 py-1.5 font-semibold text-white hover:bg-sunset-deep"
              >
                Try again
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="mx-auto max-w-2xl">
          {common.length > 0 && (
            <ul aria-label="Common questions" className="mb-3 flex flex-wrap gap-2">
              {common.map((q) => (
                <li key={q}>
                  <button
                    type="button"
                    onClick={() => sendMessage(id, q)}
                    className="rounded-full bg-blush px-4 py-1.5 text-left text-sm font-medium hover:bg-lumber"
                  >
                    {q}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={send} className="flex items-end gap-2 rounded-3xl border border-ink/60 bg-white p-2 pl-5 has-[textarea:focus-visible]:border-sunset has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-sunset">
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
              className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none bg-transparent py-2 placeholder:text-muted"
            />
            <button
              aria-label="Send"
              title="Send"
              disabled={!draft.trim() || Boolean(activity) || !jurisdiction}
              className="grid size-10 shrink-0 place-items-center rounded-full bg-sunset text-xl text-white hover:bg-sunset-deep disabled:bg-line disabled:text-muted"
            >
              <MdSend aria-hidden />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

function AgentText({ message }: { message: AgentMessage }) {
  return (
    <>
      <p className="wrap-break-word whitespace-pre-line">{message.text}</p>
      {message.facts.length > 0 && (
        <ul className="mt-4 space-y-3 rounded-2xl bg-blush px-5 py-4">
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
