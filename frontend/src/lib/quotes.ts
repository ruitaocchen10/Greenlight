import type { Evidence, Page } from "./types.ts";

/**
 * Reduces text to its exact words and numbers. Formatting and punctuation differences don't
 * fail a real quote, but any changed, missing or added word or digit does.
 */
export function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/[‘’']/g, "")
    .replace(/(\d),(?=\d{3})/g, "$1")
    .replace(/(?<!\d)\.|\.(?!\d)/g, " ")
    .replace(/[^\p{L}\p{N}$%.]+/gu, " ")
    .trim()
    .toLowerCase();
}

const MIN_QUOTE_LENGTH = 12;

/** Returns the evidence only if the quote really appears on the cited page. */
export function verifyQuote(quote: string, pageId: number, pages: Page[]): Evidence | null {
  const page = pages.find((p) => p.id === pageId);
  const needle = normalize(quote);
  if (!page || needle.length < MIN_QUOTE_LENGTH) return null;
  if (!` ${normalize(page.text)} `.includes(` ${needle} `)) return null;
  const shown = quote.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/<[^>]+>/g, "").replace(/[*_`#|]/g, " ").replace(/\s+/g, " ").trim();
  return { quote: shown, url: page.url, title: page.title };
}

const digits = (s: string) => s.replace(/\D/g, "");

/** A wrong phone number or email is worse than none, so each must appear on an extracted page. */
export function contactDetailsAppear(text: string, pages: Page[]): boolean {
  const phones = text.match(/\(?\d{3}\)?[\s.-]?\d{3}[\s.-]\d{4}/g) ?? [];
  const emails = text.match(/[\w.+-]+@[\w-]+\.[\w.-]*\w/g) ?? [];
  return (
    phones.every((phone) =>
      pages.some((p) =>
        (p.text.match(/\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}/g) ?? []).some(
          (found) => digits(found) === digits(phone),
        ),
      ),
    ) &&
    emails.every((email) => pages.some((p) => p.text.toLowerCase().includes(email.toLowerCase())))
  );
}
