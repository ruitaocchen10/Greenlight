export function QuestionField(props: {
  name: string;
  question: string;
  options?: string[];
  placeholder?: string;
  children?: React.ReactNode;
}) {
  const { name, question, options, placeholder, children } = props;
  if (!options) {
    return (
      <div>
        <label htmlFor={name} className="mb-2 block font-bold">
          {question}
        </label>
        {children}
        <input
          id={name}
          name={name}
          maxLength={200}
          placeholder={placeholder && `For example, ${placeholder}`}
          className="w-full max-w-md rounded-md border-2 border-ink bg-white px-4 py-3 placeholder:text-muted"
        />
      </div>
    );
  }
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{question}</legend>
      {children}
      <div className="flex flex-wrap gap-2">
        {[...options, "Not sure"].map((option) => (
          <label
            key={option}
            className="cursor-pointer rounded-md border-2 border-ink px-4 py-2 has-checked:bg-sign has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-caution"
          >
            <input
              type="radio"
              name={name}
              value={option === "Not sure" ? "" : option}
              className="sr-only"
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Blank and "Not sure" both count as unanswered. */
export function readAnswers(form: HTMLFormElement, questions: string[]) {
  const data = new FormData(form);
  return questions.map((question, i) => ({
    question,
    answer: String(data.get(`q${i}`) ?? "").trim() || null,
  }));
}
