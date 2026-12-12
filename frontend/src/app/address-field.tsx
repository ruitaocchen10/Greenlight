"use client";

import { useEffect, useRef, useState } from "react";
import { MdPlace } from "react-icons/md";
import type { AddressSuggestion } from "@/lib/types";
import { post } from "./post";

export function AddressField(props: {
  getSessionToken: () => string;
  selected: AddressSuggestion | null;
  onSelect: (s: AddressSuggestion | null) => void;
}) {
  const { getSessionToken, selected, onSelect } = props;
  const [text, setText] = useState("");
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [status, setStatus] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  function change(value: string) {
    setText(value);
    onSelect(null);
    clearTimeout(timer.current);
    const request = ++latest.current;
    if (value.trim().length < 4) {
      setSuggestions([]);
      setStatus("");
      return;
    }
    timer.current = setTimeout(async () => {
      try {
        const data = await post<{ suggestions: AddressSuggestion[] }>("/api/address/suggest", {
          input: value.trim(),
          sessionToken: getSessionToken(),
        });
        if (request !== latest.current) return;
        setSuggestions(data.suggestions);
        setStatus(data.suggestions.length ? "" : "No match yet. Keep typing, or check the spelling.");
      } catch {
        if (request === latest.current) setStatus("Address search isn't responding. Keep typing to try again.");
      }
    }, 300);
  }

  function choose(s: AddressSuggestion) {
    latest.current++;
    setText(s.label);
    setSuggestions([]);
    setStatus("");
    onSelect({ ...s, typed: text });
  }

  const open = suggestions.length > 0 && !selected;
  return (
    <div className="relative min-w-0 flex-1 max-sm:basis-full">
      <div className="flex items-center gap-1">
        <MdPlace aria-hidden className="shrink-0 text-xl text-muted" />
        <label htmlFor="address" className="sr-only">
          Project address
        </label>
        <input
          id="address"
          value={text}
          onChange={(e) => change(e.target.value)}
          autoComplete="off"
          placeholder="Street address"
          aria-describedby="address-status"
          className="w-full min-w-0 rounded-md bg-transparent px-2 py-2 text-lg placeholder:text-muted"
        />
      </div>
      {open && (
        <ul
          aria-label="Matching addresses"
          className="absolute inset-x-0 top-full z-10 mt-2 max-h-72 overflow-y-auto rounded-xl border border-line bg-white p-1.5 shadow-lg"
        >
          {suggestions.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => choose(s)}
                className="w-full rounded-md px-3 py-2 text-left hover:bg-fill"
              >
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p id="address-status" role="status" className="text-sm text-muted empty:hidden">
        {status}
      </p>
    </div>
  );
}
