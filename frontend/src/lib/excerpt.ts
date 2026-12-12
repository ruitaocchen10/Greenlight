export const MAX_PAGE_CHARS = 24_000;
const CHUNK_CHARS = 1_500;

const PERMIT_WORDS =
  /permit|fee|\$|valuation|homeowner|owner|affidavit|contractor|licen[cs]e|exempt|required|submit|application|site plan|survey|drawing|setback|height|square f|inspection|phone|email|\d{3}[-.)\s]+\d{3}[-.\s]\d{4}/gi;

/**
 * Keeps a long page (fee schedules, code chapters) to its most relevant passages,
 * in their original order and wording so quotes from them can still be checked.
 */
export function excerpt(text: string, projectWords: string[]): { text: string; excerpted: boolean } {
  if (text.length <= MAX_PAGE_CHARS) return { text, excerpted: false };

  const chunks: string[] = [];
  let current = "";
  for (const line of text.split("\n").flatMap((l) => l.match(/.{1,1500}/g) ?? [""])) {
    if (current && current.length + line.length > CHUNK_CHARS) {
      chunks.push(current);
      current = "";
    }
    current += `${line}\n`;
  }
  if (current) chunks.push(current);

  const project = new RegExp(projectWords.join("|"), "gi");
  const keep = chunks
    .map((chunk, index) => ({
      index,
      score:
        (chunk.match(project)?.length ?? 0) * 4 +
        (chunk.match(PERMIT_WORDS)?.length ?? 0) +
        (index === 0 ? 5 : 0),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index);

  const picked: number[] = [];
  let size = 0;
  for (const { index } of keep) {
    const cost = chunks[index].length + 8;
    if (size + cost > MAX_PAGE_CHARS) continue;
    picked.push(index);
    size += cost;
  }
  picked.sort((a, b) => a - b);
  return { text: picked.map((i) => chunks[i]).join("\n[...]\n"), excerpted: true };
}
