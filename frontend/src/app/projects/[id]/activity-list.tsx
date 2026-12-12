import { MdCheck, MdClose } from "react-icons/md";
import type { Activity } from "@/lib/types";

/** Everything done so far for the reply the homeowner is waiting on. */
export function ActivityList({ activities }: { activities: Activity[] }) {
  return (
    <ul className="space-y-3">
      {activities.map(({ id, text, detail, state }) => (
        <li key={id} className={`flex gap-3 ${state === "active" ? "" : "text-muted"}`}>
          <Mark state={state} />
          <span className="min-w-0 wrap-break-word">
            {text}
            {/* Changes every few seconds, which is too much to read aloud. */}
            {detail && (
              <span aria-live="off" className="line-clamp-2 text-sm text-muted">
                {detail}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** One line above the questions, so it can change without moving them. */
export function LatestActivity({ activities }: { activities: Activity[] }) {
  const latest = activities.findLast((a) => a.state === "active") ?? activities.at(-1);
  if (!latest) return null;
  return (
    <p className="mt-4 flex gap-3 text-muted">
      <Mark state={latest.state} />
      <span className="truncate">
        {latest.text}
        {latest.detail && (
          <span aria-live="off" className="text-sm">
            {" "}
            ({latest.detail})
          </span>
        )}
      </span>
    </p>
  );
}

function Mark({ state }: { state: Activity["state"] }) {
  return (
    <span aria-hidden className="grid h-6 w-5 shrink-0 place-items-center text-xl">
      {state === "active" && (
        <span className="size-4 animate-spin rounded-full border-2 border-line border-t-accent motion-reduce:animate-none" />
      )}
      {state === "done" && <MdCheck />}
      {state === "failed" && <MdClose />}
    </span>
  );
}
