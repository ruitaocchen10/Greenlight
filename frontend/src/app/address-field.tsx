"use client";

import { useEffect, useRef, useState } from "react";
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

  return (
    <div>
      <label htmlFor="address" className="mb-2 block font-bold">
        Where are you building?
      </label>
      <input
        id="address"
        value={text}
        onChange={(e) => change(e.target.value)}
        autoComplete="off"
        placeholder="Street address"
        className="w-full rounded-md border-2 border-ink bg-white px-4 py-3 placeholder:text-muted"
      />
      {suggestions.length > 0 && !selected && (
        <ul aria-label="Matching addresses" className="mt-1 rounded-md border border-line bg-white">
          {suggestions.map((s) => (
            <li key={s.id} className="border-b border-line last:border-0">
              <button type="button" onClick={() => choose(s)} className="w-full px-4 py-3 text-left hover:bg-road">
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="mt-1 min-h-6 text-base text-muted">
        {status}
      </p>
    </div>
  );
}
