import { NewProject } from "./new-project";
import { ProjectsOverview } from "./projects-overview";

export default function Home() {
  return (
    <main className="h-full overflow-y-auto px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl tracking-tight">What are you building?</h1>
        <p className="mt-1.5 text-muted">
          Tell us the idea and the address. We read your city&apos;s rules and plan the project with you.
        </p>
        <NewProject />
        <ProjectsOverview />
      </div>
    </main>
  );
}
