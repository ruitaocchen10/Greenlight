import assert from "node:assert/strict";
import { test } from "node:test";
import { excerpt, MAX_PAGE_CHARS } from "./excerpt.ts";
import { fromGeographies, knownDomain } from "./jurisdiction.ts";
import { feeScheduleLinks, pageKey } from "./links.ts";
import { contactDetailsAppear, verifyQuote } from "./quotes.ts";
import { checkSlot } from "./report.ts";
import type { Page } from "./types.ts";

const pages: Page[] = [
  {
    id: 1,
    url: "https://example.gov/decks",
    title: "Decks",
    excerpted: false,
    text: "## Decks\nA **building permit** is required for any\ndeck over [30 inches](https://example.gov/x) above grade.\n| Fee | $150.00 |\nCall (404) 555-0100 or permits@example.gov. It’s open daily.",
  },
];

test("a real quote passes despite markdown, line breaks and curly quotes", () => {
  const quote = "A building permit is required for any deck over 30 inches above grade.";
  assert.equal(verifyQuote(quote, 1, pages)?.url, "https://example.gov/decks");
  assert.ok(verifyQuote("It's open daily.", 1, pages));
});

test("an altered, misattributed or trivial quote fails", () => {
  assert.equal(verifyQuote("0 inches above grade", 1, pages), null);
  assert.equal(verifyQuote("Fee $150.50 Call (404) 555", 1, pages), null);
  assert.equal(verifyQuote("A building permit is not required for any deck", 1, pages), null);
  assert.equal(verifyQuote("deck over 36 inches above grade", 1, pages), null);
  assert.equal(verifyQuote("A building permit is required", 2, pages), null);
  assert.equal(verifyQuote("deck", 1, pages), null);
});

test("quotes are shown without link code", () => {
  assert.equal(
    verifyQuote("deck over [30 inches](https://example.gov/x) above grade", 1, pages)?.quote,
    "deck over 30 inches above grade",
  );
});

test("fee schedule links are found, and page variants count once", () => {
  const md = "See the [City's Fee Schedule (PDF)](/DocumentCenter/View/9/Fees) or [apply](/apply) or [x](mailto:a@b.gov).";
  assert.deepEqual(feeScheduleLinks(md, "https://www.example.gov/263/Permits"), [
    "https://www.example.gov/DocumentCenter/View/9/Fees",
  ]);
  assert.equal(pageKey("https://www.example.gov/A/"), pageKey("http://example.gov/a"));
});

test("phone numbers and emails must appear on a page", () => {
  assert.ok(contactDetailsAppear("Call 404-555-0100 or permits@example.gov.", pages));
  assert.ok(!contactDetailsAppear("Call 404-555-0199.", pages));
  assert.ok(!contactDetailsAppear("Email decks@example.gov", pages));
});

test("a slot loses its headline when any claim fails, and is Unconfirmed when all do", () => {
  const good = { text: "You need a permit.", quote: "A building permit is required for any deck", pageId: 1 };
  const bad = { text: "It costs $99.", quote: "The fee for a deck is $99.00", pageId: 1 };
  assert.equal(checkSlot({ headline: "Yes.", claims: [good] }, pages).headline, "Yes.");
  const partial = checkSlot({ headline: "Yes, for $99.", claims: [good, bad] }, pages);
  assert.equal(partial.headline, null);
  assert.equal(partial.claims.length, 1);
  assert.deepEqual(checkSlot({ headline: "It costs $99.", claims: [bad] }, pages), { headline: null, claims: [] });
});

const geo = (extra: object) => ({
  States: [{ NAME: "Georgia", BASENAME: "Georgia", FUNCSTAT: "A", STUSAB: "GA" }],
  Counties: [{ NAME: "DeKalb County", BASENAME: "DeKalb", FUNCSTAT: "A" }],
  "County Subdivisions": [{ NAME: "Tucker CCD", BASENAME: "Tucker", FUNCSTAT: "S" }],
  ...extra,
});

test("a city governs its lots, and the county governs unincorporated ones", () => {
  const city = fromGeographies(
    geo({ "Incorporated Places": [{ NAME: "Brookhaven city", BASENAME: "Brookhaven", FUNCSTAT: "A" }] }),
  );
  assert.equal(city?.name, "Brookhaven");
  assert.equal(knownDomain(city!), "brookhavenga.gov");
  const county = fromGeographies(geo({}));
  assert.equal(county?.kind, "county");
  assert.equal(knownDomain(county!), "dekalbcountyga.gov");
  assert.equal(fromGeographies({}), null);
});

test("a long page is cut to relevant passages with wording intact", () => {
  const filler = "Minutes of the arts council meeting.\n".repeat(2_000);
  const rule = "A deck permit fee of $150 applies to every residential deck.";
  const result = excerpt(`${filler}${rule}\n${filler}`, ["deck"]);
  assert.ok(result.excerpted);
  assert.ok(result.text.length <= MAX_PAGE_CHARS);
  assert.ok(result.text.includes(rule));
});
