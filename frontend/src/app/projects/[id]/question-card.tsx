import type { Question } from "@/lib/types";
import { Source } from "../../source";

/** Scope Questions and Rule Questions, answered together and sent as one message. */
export function QuestionCard({ questions, onAnswer }: { questions: Question[]; onAnswer: (text: string) => void }) {
  return (
    <form
      className="mt-4 space-y-6 rounded-2xl border border-line bg-white p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const answers = questions.map((q, i) => `${q.question} ${String(data.get(`q${i}`) ?? "").trim() || "Not sure"}`);
        onAnswer(answers.join("\n"));
      }}
    >
      {questions.map((q, i) => {
        const why = q.reason && q.evidence && (
          <div className="mb-3">
            {q.reason}
            <Source evidence={q.evidence} />
          </div>
        );
        return q.options.length ? (
          <fieldset key={i}>
            <legend className="mb-2 font-semibold">{q.question}</legend>
            {why}
            <div className="flex flex-wrap gap-2">
              {[...q.options, "Not sure"].map((option) => (
                <label
                  key={option}
                  className="cursor-pointer rounded-full border border-ink/40 px-4 py-1.5 hover:border-ink has-checked:border-sunset has-checked:bg-sunset has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-sunset"
                >
                  <input type="radio" name={`q${i}`} value={option} className="sr-only" />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <div key={i}>
            <label htmlFor={`q${i}`} className="mb-2 block font-semibold">
              {q.question}
            </label>
            {why}
            <input
              id={`q${i}`}
              name={`q${i}`}
              maxLength={300}
              autoComplete="off"
              placeholder={q.placeholder && `For example, ${q.placeholder}`}
              className="w-full max-w-sm rounded-xl border border-ink/40 bg-white px-4 py-2 placeholder:text-muted"
            />
          </div>
        );
      })}
      <div className="flex items-center gap-5">
        <button className="rounded-full bg-sunset px-6 py-2 font-semibold text-white hover:bg-sunset-deep">
          Send answers
        </button>
        <button
          type="button"
          onClick={() => onAnswer("I'm not sure about those yet. Carry on without them.")}
          className="underline underline-offset-4"
        >
          Skip
        </button>
      </div>
    </form>
  );
}
