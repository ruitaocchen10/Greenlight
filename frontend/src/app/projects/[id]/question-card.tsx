import type { Question } from "@/lib/types";
import { Source } from "../../source";

/** Scope Questions and Rule Questions, answered together and sent as one message. */
export function QuestionCard({ questions, onAnswer }: { questions: Question[]; onAnswer: (text: string) => void }) {
  return (
    <form
      className="mt-4 space-y-6 rounded-xl border border-line bg-white p-5"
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
            <legend className="mb-2 font-medium">{q.question}</legend>
            {why}
            <div className="flex flex-wrap gap-2">
              {[...q.options, "Not sure"].map((option) => (
                <label
                  key={option}
                  className="cursor-pointer rounded-full border border-muted/60 px-4 py-1.5 hover:border-ink has-checked:border-accent has-checked:bg-tint has-checked:text-accent-deep has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
                >
                  <input type="radio" name={`q${i}`} value={option} className="sr-only" />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <div key={i}>
            <label htmlFor={`q${i}`} className="mb-2 block font-medium">
              {q.question}
            </label>
            {why}
            <input
              id={`q${i}`}
              name={`q${i}`}
              maxLength={300}
              autoComplete="off"
              placeholder={q.placeholder && `For example, ${q.placeholder}`}
              className="w-full max-w-sm rounded-md border border-muted/60 bg-white px-4 py-2 placeholder:text-muted"
            />
          </div>
        );
      })}
      <div className="flex items-center gap-5">
        <button className="rounded-full bg-accent px-5 py-2 font-medium text-white hover:bg-accent-deep">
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
