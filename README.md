# CashFlow Match (Demo)

Small local demo app for O2C cash application matching. Built as a minimal Vite + React SPA with seeded demo data. No external DB or APIs.

Getting started

1. Install dependencies

```bash
npm install
```

2. Run the dev server

```bash
npm run dev
```

Open the URL printed by Vite (usually http://localhost:5173).

What’s included
- Dashboard with three KPI cards: Cash Application Rate, DSO, Unapplied Cash Backlog
- Payment matching queue table with seeded demo data (exact-match, fuzzy, unmatched examples)
- Click a payment to view payment and candidate invoice details (modal)

Notes
- This first step focuses on UI and seeded data only. Matching logic and backend persistence can be added later.
