import { NewProject } from "./new-project";
import { ProjectsOverview } from "./projects-overview";

export default function Home() {
  return (
    <main className="h-full overflow-y-auto px-4 pb-8 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="pt-[clamp(2.5rem,11vh,7.5rem)] text-center font-display text-4xl font-semibold tracking-tight text-balance text-white sm:text-6xl">
          What are you building?
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-center text-lg text-balance text-white">
          Tell us the idea and the address. We read your city&apos;s rules and plan the project with you.
        </p>
        <NewProject />
        <ProjectsOverview />
      </div>
    </main>
  );
}
