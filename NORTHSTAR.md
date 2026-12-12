Claude Community x Tavily Build Day · Atlanta · Track 1: City Hall Decoded

# Permit Path ATL

Tell us your address and what you want to build. We tell you who governs your lot, which permits you need, what it costs, and who to call, with a link to the city page behind every answer. In general, we tell you how to proceed with your project.

"The same deck needs three different answers at three 'Atlanta' addresses. We give you the right one."

## Who it is for

A homeowner doing a small project themselves: a deck, a detached garage or carport, a fence. They do not know whether they need a permit, whether they are allowed to do the work themselves, which office handles it, or what to bring.

## Where it works

The engine works for any US address: the address lookup is national and Tavily can read any city's permit pages. Today it is tested and demoed on metro Atlanta only.

## How it works

Terms in capitals are defined in `GLOSSARY.md`.

1. **Address and project.** The homeowner picks their address from Google Places suggestions, then clicks deck, garage or carport, or fence, or describes something else in a free-text box. Only the three buttons are tested.
2. **Jurisdiction.** The map point goes to the free Census boundary lookup, which returns the city and county. Many "Atlanta" mailing addresses are really Sandy Springs, Brookhaven, Decatur or unincorporated DeKalb or Fulton. We show this prominently and let the homeowner correct it. If the lookup fails, they enter the city or county from their property tax bill and the report says we did not confirm it. We never assume the Jurisdiction from the Mailing City.
3. **Scope Questions.** Two or three basics (size, height, attached or not), all optional. Research runs in the background meanwhile.
4. **Tavily research, always live.** Search and extract the Jurisdiction's permit pages, fee schedule and contact page. Official website domains are stored for the metro Atlanta places named above; anywhere else, a first search finds the domain.
5. **Rule Questions.** Up to three, on one screen, asked only when the rules we found turn on the answer. Each shows its reason and source. All can be skipped; a skipped one becomes a stated condition in the report.
6. **Permit Report.** Claude reads the extracted pages and fills the seven slots below.
7. **Follow-ups.** The homeowner keeps asking within the same Project, by typing or by clicking a Common Question. The agent can run new Tavily searches.
8. **Outreach.** The agent drafts an email to the Permit Office, for example about an Unconfirmed answer. The homeowner edits it and clicks Send. It never sends on its own and never contacts anyone else.

## The Permit Report

1. Who governs your lot
2. Whether you need a permit, and which ones
3. Whether you can do the work yourself
4. What it costs
5. What to bring or submit
6. Who to call
7. Your next steps, in order

## Trust rules

- Only Official Sources count. Contractor blogs and permit-advice sites never do.
- Every answer carries an exact quote and a link. Code checks that the quote appears in the page Tavily returned; if it does not, the answer is not shown.
- With no verified quote, the slot says "We couldn't confirm this" and points to the Permit Office.
- Two slots work differently: "who governs your lot" comes from the Census boundary lookup, and "next steps" draws on the other slots.
- The report shows the date it was checked and says the Permit Office has the final word.

## Build order

Stopping after any step should leave something that works.

1. **Core (required):** address through to the Permit Report
2. **Follow-ups and Common Questions (required)**
3. **Outreach:** a draft with copy and open-in-email buttons, then Gmail through Composio
4. **Saved Projects:** kept in the browser, with a list to reopen; no accounts
5. **FAQ:** general questions on the home page, only with answers true at any address
6. **Free-text projects**

Technical shape: one Next.js app in `frontend/`, with server routes calling Google, Census, Tavily and Claude. The report is a fixed sequence of steps in code; Follow-ups are a free agent. No database.

## Later, not now

- **Contractor recommendations**, for when the homeowner cannot do the work themselves. Open question: how to choose or vouch for contractors when no Official Source says who does good work.
