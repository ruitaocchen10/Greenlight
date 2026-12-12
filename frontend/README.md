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
npm test        # quote check, jurisdiction rules, page excerpts
npm run lint
npm run build
```

## Where things are

- `src/lib/jurisdiction.ts`: map point to Jurisdiction, and the stored official domains
- `src/lib/research.ts`: live Tavily search and extract, official sites only
- `src/lib/report.ts`: Rule Questions, the Permit Report and next steps
- `src/lib/quotes.ts`: the check that every quote is really on the cited page
- `src/app/project-flow.tsx`: the screens
