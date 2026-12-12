import { Suspense } from "react";
import { ProjectView } from "./project-view";

export default function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  return (
    <Suspense>
      {params.then(({ id }) => (
        <ProjectView key={id} id={id} />
      ))}
    </Suspense>
  );
}
