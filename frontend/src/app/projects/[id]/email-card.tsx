import { useId, useState } from "react";
import { LuCopy, LuMail } from "react-icons/lu";
import type { Email } from "@/lib/types";

/** Outreach to the Permit Office. The homeowner edits it and sends it from their own email app. */
export function EmailCard({ draft, onSave }: { draft: Email; onSave: (email: Email) => void }) {
  const id = useId();
  const [email, setEmail] = useState(draft);
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const field = (name: keyof Email) => ({
    id: `${id}-${name}`,
    value: email[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setEmail({ ...email, [name]: e.target.value });
      setCopied(null);
    },
    onBlur: () => {
      if (email[name] !== draft[name]) onSave(email);
    },
  });
  const row = "flex items-baseline gap-3 border-b border-line px-4 py-2.5";
  const mailto = `mailto:${encodeURIComponent(email.to).replace("%40", "@")}?subject=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(email.body.replace(/\r?\n/g, "\r\n"))}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(email.body);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <section aria-label="Email draft" className="mt-4 overflow-hidden rounded-xl border border-line bg-white">
      <div className={row}>
        <label htmlFor={`${id}-to`} className="w-16 shrink-0 text-sm text-muted">
          To
        </label>
        <input
          type="email"
          maxLength={320}
          placeholder="We found no official email address"
          className="min-w-0 flex-1 placeholder:text-muted"
          {...field("to")}
        />
      </div>
      <div className={row}>
        <label htmlFor={`${id}-subject`} className="w-16 shrink-0 text-sm text-muted">
          Subject
        </label>
        <input maxLength={300} className="min-w-0 flex-1 font-medium" {...field("subject")} />
      </div>
      <label htmlFor={`${id}-body`} className="sr-only">
        Email text
      </label>
      <textarea maxLength={5000} className="block field-sizing-content min-h-40 w-full resize-none px-4 py-4" {...field("body")} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line px-4 py-3">
        <a
          href={mailto}
          className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-1.5 font-medium text-white hover:bg-accent-deep"
        >
          <LuMail aria-hidden className="text-base" />
          Open in email
        </a>
        <button type="button" onClick={copy} className="inline-flex items-center gap-2 text-accent-deep hover:underline">
          <LuCopy aria-hidden />
          Copy text
        </button>
        <span role="status" className="text-sm text-muted">
          {copied === "yes" && "Copied"}
          {copied === "failed" && "Your browser blocked copying. Select the text instead."}
        </span>
      </div>
    </section>
  );
}
