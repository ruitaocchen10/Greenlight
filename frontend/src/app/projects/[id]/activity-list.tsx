import { MdCheck, MdClose } from "react-icons/md";
import type { Activity } from "@/lib/types";

/** Everything done so far for the reply the homeowner is waiting on. */
export function ActivityList({ activities }: { activities: Activity[] }) {
  return (
    <ul className="space-y-3">
      {activities.map(({ id, text, detail, state }) => (
        <li key={id} className={`rise flex gap-3 transition-colors duration-300 ${state === "active" ? "" : "text-muted"}`}>
          <Mark state={state} />
          <span className="min-w-0 wrap-break-word">
            <span key={text} className="fade">
              <span className={state === "active" ? "sheen" : ""}>{text}</span>
            </span>
            {/* Changes every few seconds, which is too much to read aloud. */}
            {detail && (
              <span key={detail} aria-live="off" className="fade line-clamp-2 text-sm text-muted">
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
      <span key={latest.id + latest.state} className="fade truncate">
        <span className={latest.state === "active" ? "sheen" : ""}>{latest.text}</span>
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
      {state === "active" && <DotWave />}
      {state === "done" && <MdCheck className="fade" />}
      {state === "failed" && <MdClose className="fade" />}
    </span>
  );
}

/** Nine dots that light up in a wave from corner to corner for as long as the work runs. */
function DotWave() {
  return (
    <svg viewBox="0 0 20 20" className="size-4.5 fill-accent">
      {[0, 1, 2].flatMap((row) =>
        [0, 1, 2].map((column) => (
          <circle
            key={`${row}${column}`}
            cx={3 + column * 7}
            cy={3 + row * 7}
            r={2.4}
            className="wave"
            style={{ animationDelay: `${(row + column) * 130 - 1600}ms` }}
          />
        )),
      )}
    </svg>
  );
}
