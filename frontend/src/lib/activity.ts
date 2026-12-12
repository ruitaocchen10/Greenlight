import type { Activity } from "./types.ts";

type Emit = (event: { type: "activity"; activity: Activity }) => void;
type Outcome = Pick<Activity, "text" | "detail">;

/** Reports work to the homeowner as it happens. Only report what has really started or finished. */
export function activityLog(emit: Emit) {
  function start(text: string, detail?: string) {
    const id = crypto.randomUUID();
    const send = (state: Activity["state"], outcome: Outcome) =>
      emit({ type: "activity", activity: { id, state, ...outcome } });
    send("active", { text, detail });
    return {
      update: (latest: string) => send("active", { text, detail: latest }),
      finish: (outcome: Outcome = { text }) => send("done", outcome),
      fail: () => send("failed", { text, detail: "This didn't work" }),
    };
  }

  /** Shows `text` while `work` runs, then what came of it. */
  async function track<T>(
    text: string,
    work: (update: (detail: string) => void) => Promise<T>,
    outcome: (result: T) => Outcome,
    detail?: string,
  ): Promise<T> {
    const activity = start(text, detail);
    try {
      const result = await work(activity.update);
      activity.finish(outcome(result));
      return result;
    } catch (error) {
      activity.fail();
      throw error;
    }
  }

  return { start, track };
}
export type ActivityLog = ReturnType<typeof activityLog>;

export const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;
