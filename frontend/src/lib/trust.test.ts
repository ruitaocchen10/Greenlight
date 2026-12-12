import assert from "node:assert/strict";
import { test } from "node:test";
import { checkAction } from "./actions.ts";
import { activityLog } from "./activity.ts";
import { checkReply } from "./agent.ts";
import { excerpt, MAX_PAGE_CHARS } from "./excerpt.ts";
import { fromGeographies, knownDomain } from "./jurisdiction.ts";
import { feeScheduleLinks, pageKey, readableTitle } from "./links.ts";
import { detectType, scopeQuestions } from "./projects.ts";
import { contactDetailsAppear, verifyQuote } from "./quotes.ts";
import { checkSlot, slotUnderway } from "./report.ts";
import type { Activity, Page } from "./types.ts";

const pages: Page[] = [
  {
    id: 1,
    url: "https://example.gov/decks",
    title: "Decks",
    excerpted: false,
    text: "## Decks\nA **building permit** is required for any\ndeck over[30 inches](https://example.gov/x) above grade.\n| Fee | $150.00 |\nCall (404) 555-0100 or permits@example.gov. It’s open daily.",
  },
];

test("a real quote passes despite markdown, line breaks and curly quotes", () => {
  const quote = "A building permit is required for any deck over 30 inches above grade.";
  assert.equal(verifyQuote(quote, 1, pages)?.url, "https://example.gov/decks");
  assert.ok(verifyQuote("It's open daily.", 1, pages));
  assert.ok(verifyQuote("required for any deck over", 1, pages));
});

test("an altered or trivial quote fails", () => {
  assert.equal(verifyQuote("0 inches above grade", 1, pages), null);
  assert.equal(verifyQuote("Fee $150.50 Call (404) 555", 1, pages), null);
  assert.equal(verifyQuote("A building permit is not required for any deck", 1, pages), null);
  assert.equal(verifyQuote("deck over 36 inches above grade", 1, pages), null);
  assert.equal(verifyQuote("deck", 1, pages), null);
});

test("a real quote credited to the wrong page links to the right one", () => {
  const other: Page = { ...pages[0], id: 2, url: "https://example.gov/fences", text: "Fences may be six feet tall." };
  const both = [...pages, other];
  assert.equal(verifyQuote("A building permit is required", 2, both)?.url, "https://example.gov/decks");
  assert.equal(verifyQuote("A fence permit is required", 2, both), null);
});

test("link names are readable", () => {
  assert.equal(readableTitle("FAQs - CivicPlus.CMS.FAQ", "https://a.gov/faq.aspx"), "FAQs");
  assert.equal(readableTitle("https://a.gov/x/Deck%20Guide.pdf", "https://a.gov/x/Deck%20Guide.pdf"), "Deck Guide");
});

test("a stray less-than sign doesn't hide the text after it", () => {
  const page = { ...pages[0], text: "Decks < 30 inches high are exempt.<br>Stairs need a handrail. Spans > 10 feet need beams." };
  assert.ok(verifyQuote("Stairs need a handrail.", 1, [page]));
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

test("a chat reply drops facts and rule reasons whose quotes aren't real", () => {
  const { message, rejected } = checkReply(
    {
      message: "You need a permit.",
      facts: [
        { text: "Decks over 30 inches need a permit.", quote: "required for any deck over 30 inches above grade", pageId: 1 },
        { text: "Decks need two inspections.", quote: "two inspections are required for every deck", pageId: 1 },
      ],
      questions: [
        {
          question: "How high is it?",
          options: ["Under 30 inches", "Over 30 inches", "Not sure"],
          rule: { reason: "Low decks are exempt.", quote: "low decks are always exempt here", pageId: 1 },
        },
      ],
      email: null,
    },
    pages,
  );
  assert.deepEqual(message.facts.map((f) => f.text), ["Decks over 30 inches need a permit."]);
  assert.deepEqual(message.questions, [{ question: "How high is it?", options: ["Under 30 inches", "Over 30 inches"] }]);
  assert.equal(rejected.length, 2);
});

test("a phone number in a chat message must be on an official page", () => {
  const reply = (message: string) => checkReply({ message, facts: [], questions: [], email: null }, pages).rejected.length;
  assert.equal(reply("Call (404) 555-0100."), 0);
  assert.equal(reply("Call (404) 555-0199."), 1);
});

test("the project type and known details come from the homeowner's words", () => {
  assert.equal(detectType("A 12 x 16 deck out back"), "deck");
  assert.equal(detectType("a pool with fencing"), "fence");
  assert.equal(detectType("backyard shed"), "other");
  assert.deepEqual(
    scopeQuestions("deck", "A 12 x 16 attached deck").map((q) => q.question),
    ["How high off the ground is it at its highest point?"],
  );
});

test("report progress follows the slot being written, not words inside an answer", () => {
  assert.equal(slotUnderway(""), undefined);
  assert.equal(slotUnderway('{"permits": {"headline": "You need'), "permits");
  assert.equal(slotUnderway(JSON.stringify({ permits: { headline: 'The page says "cost": $50' } })), "permits");
  assert.equal(slotUnderway('{"permits":{},"diy":{},"cost":{'), "cost");
});

test("work that fails is reported as failed, and the error still surfaces", async () => {
  const seen: Activity[] = [];
  const log = activityLog(({ activity }) => seen.push(activity));
  await log.track("Reading", async () => 2, (n) => ({ text: `Read ${n}` }));
  await assert.rejects(log.track("Searching", () => Promise.reject(new Error("down")), () => ({ text: "Searched" })));
  assert.deepEqual(
    seen.map((a) => [a.text, a.state]),
    [["Reading", "active"], ["Read 2", "done"], ["Searching", "active"], ["Searching", "failed"]],
  );
  assert.equal(seen[0].id, seen[1].id);
});

test("a step's button only opens or calls what an official page gives", () => {
  const linked: Page[] = [
    { ...pages[0], text: `${pages[0].text}\n[Permit portal](https://aca.example.com/apply) [Our Facebook](https://facebook.com/x)` },
  ];
  const check = (kind: "open" | "call" | "ask", target: string) => checkAction({ kind, label: "Go", target }, linked);
  assert.equal(check("open", "https://aca.example.com/apply")?.kind, "open");
  assert.equal(check("open", "https://example.gov/decks")?.kind, "open");
  assert.equal(check("open", "https://example.gov/made-up"), undefined);
  assert.equal(check("open", "https://facebook.com/x"), undefined);
  assert.equal(check("open", "javascript:alert(1)"), undefined);
  assert.equal(check("call", "(404) 555-0100")?.label, "Call (404) 555-0100");
  assert.equal(check("call", "(404) 555-0199"), undefined);
  assert.equal(check("call", "the permit office"), undefined);
  assert.equal(check("ask", "Email decks@example.gov"), undefined);
  assert.equal(checkAction(null, linked), undefined);
});

test("an email draft goes only to an official address, and may carry the homeowner's own number", () => {
  const reply = (to: string, body: string) =>
    checkReply(
      { message: "Here it is.", facts: [], questions: [], email: { to, subject: "Deck", body } },
      pages,
      "I'm on 404-555-0177",
    );
  assert.equal(reply("permits@example.gov", "Call me on 404-555-0177.").message.email?.to, "permits@example.gov");
  assert.equal(reply("", "Hello").rejected.length, 0);
  assert.equal(reply("permits@contractor.com", "Hello").message.email, undefined);
  assert.equal(reply("the office", "Hello").message.email, undefined);
  assert.equal(reply("permits@example.gov", "Your line 404-555-0199 is busy.").rejected.length, 1);
});
