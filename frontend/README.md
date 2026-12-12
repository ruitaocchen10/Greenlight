# Permit Path ATL

The app described in [`NORTHSTAR.md`](../NORTHSTAR.md). Vocabulary is in [`GLOSSARY.md`](../GLOSSARY.md).

## Run it

```bash
npm install
cp .env.example .env.local   # then fill in the keys
npm run dev
```

Claude and Tavily keys are required. Without a Google Maps key, address search falls back to OpenStreetMap and the Census, which know fewer houses.

## Check it

```bash
npm test        # quote check, jurisdiction rules, page excerpts, chat replies
npm run lint
npm run build
```

## Where things are

- `src/lib/jurisdiction.ts`: map point to Jurisdiction, and the stored official domains
- `src/lib/research.ts`: live Tavily search and extract, official sites only
- `src/lib/agent.ts`: one turn of the chat, its tools, and the quote check on every reply
- `src/lib/report.ts`: the Permit Report and the first to-do list
- `src/lib/actions.ts`: the button on each step, and the check that its link or phone number is official
- `src/lib/activity.ts`: the live list of what the app is doing, streamed to the chat
- `src/lib/quotes.ts`: the check that every quote is really on the cited page
- `src/app/store.ts`: Projects, saved in the browser's IndexedDB, and the work in progress on each
- `src/app/page.tsx`: the home screen
- `src/app/projects/[id]/`: a Project's chat and plan
