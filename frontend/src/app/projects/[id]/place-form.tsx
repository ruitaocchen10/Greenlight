import { govern, type Project } from "../../store";

const field = "mt-1.5 w-full rounded-xl border border-ink/40 bg-white px-4 py-2.5 font-normal";

export function PlaceForm(props: { project: Project; onDone: () => void; onCancel?: () => void }) {
  const { project, onDone, onCancel } = props;
  return (
    <form
      className="max-w-xl space-y-6 overflow-y-auto p-6 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const kind = data.get("kind") === "county" ? "county" : "city";
        const typed = String(data.get("place")).trim();
        const name = kind === "county" && !/\b(county|parish|borough)$/i.test(typed) ? `${typed} County` : typed;
        govern(project.id, {
          name,
          kind,
          county: kind === "county" ? name : null,
          state: String(data.get("state")).toUpperCase(),
          confirmed: false,
        });
        onDone();
      }}
    >
      <div>
        <h2 className="font-display text-2xl font-semibold">{project.placeProblem ?? "Who governs your lot?"}</h2>
        <p className="mt-1">
          Look at your property tax bill. If it lists a city, choose that. If it lists only a county, your lot is
          unincorporated.
        </p>
      </div>
      <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
        <legend className="mb-2 font-semibold">Who taxes your property?</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name="kind" value="city" defaultChecked className="size-5 accent-sunset" />A city
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="kind" value="county" className="size-5 accent-sunset" />
          Only a county
        </label>
      </fieldset>
      <div className="flex gap-4">
        <label className="flex-1 font-semibold">
          City or county name
          <input name="place" required maxLength={80} className={field} />
        </label>
        <label className="w-24 font-semibold">
          State
          <input
            name="state"
            required
            defaultValue="GA"
            pattern="[A-Za-z]{2}"
            title="Two-letter state code"
            maxLength={2}
            className={`${field} uppercase`}
          />
        </label>
      </div>
      <div className="flex items-center gap-5">
        <button className="rounded-full bg-sunset px-6 py-2.5 font-semibold text-white hover:bg-sunset-deep">
          Use this place
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="underline underline-offset-4">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
