"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { MdSend } from "react-icons/md";
import { detectType, PROJECTS } from "@/lib/projects";
import type { AddressSuggestion, ProjectType } from "@/lib/types";
import { AddressField } from "./address-field";
import { ProjectIcon } from "./project-icon";
import { createProject } from "./store";

const TYPES = ["deck", "garage", "fence"] as const;

export function NewProject() {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [picked, setPicked] = useState<ProjectType | null>(null);
  const [address, setAddress] = useState<AddressSuggestion | null>(null);
  const [problem, setProblem] = useState("");
  // Groups one address search for Google's billing. Created on first use, not during render.
  const searchToken = useRef<string | null>(null);
  const getSessionToken = () => (searchToken.current ??= crypto.randomUUID());

  const detected = description.trim() ? detectType(description) : null;
  const type = picked ?? detected;

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (!type) return setProblem("Say what you want to build, or pick one of the three.");
    if (!address) return setProblem("Type your address, then choose it from the list.");
    const id = createProject({ address, type, description: description.trim(), sessionToken: getSessionToken() });
    router.push(`/projects/${id}`);
  }

  return (
    <form onSubmit={start} className="mx-auto mt-10 max-w-3xl">
      <div className="rounded-[2rem] border border-white/60 bg-white/20 p-2 backdrop-blur-md">
        <div className="rounded-3xl bg-white/85 p-5">
          <label htmlFor="description" className="sr-only">
            What do you want to build?
          </label>
          <textarea
            id="description"
            rows={2}
            maxLength={1000}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setProblem("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="A 12 by 16 deck off the back of the house"
            className="block w-full resize-none rounded-md bg-transparent text-lg outline-offset-8 placeholder:text-muted"
          />
          <div role="group" aria-label="Kind of project" className="mt-2 flex flex-wrap gap-2">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={type === t}
                onClick={() => {
                  setPicked(picked === t ? null : t);
                  setProblem("");
                }}
                className="flex items-center gap-2 rounded-full border border-ink/25 px-4 py-1.5 font-medium hover:border-ink aria-pressed:border-sunset aria-pressed:bg-sunset aria-pressed:text-white"
              >
                <ProjectIcon type={t} className="text-xl" />
                {PROJECTS[t].label}
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-3 border-t border-ink/15 pt-4">
            <AddressField
              getSessionToken={getSessionToken}
              selected={address}
              onSelect={(s) => {
                setAddress(s);
                setProblem("");
              }}
            />
            <button
              aria-label="Start project"
              title="Start project"
              className="grid size-12 shrink-0 place-items-center rounded-full bg-sunset text-2xl text-white hover:bg-sunset-deep"
            >
              <MdSend aria-hidden />
            </button>
          </div>
        </div>
      </div>
      <p role="alert" className="mt-3 min-h-6 text-center font-medium text-white">
        {problem}
      </p>
    </form>
  );
}
