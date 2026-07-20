# Catalog / Concierge — AI Product Recommender

A small React app that recommends products from a catalog based on natural-language input, using an AI API on the backend.

## How it works

1. The frontend shows a catalog of 10 products (phones, laptops, headphones, watches, tablets, cameras, speakers).
2. You type a preference, e.g. `a phone under $500` or `headphones for the gym`.
3. The request goes to a serverless function (`/api/recommend`), which sends the catalog + your query to an AI model and asks it to return only the products that genuinely match, with a short reason for each.
4. Matching products are highlighted in the UI with an "AI Match" badge and the model's reasoning; everything else dims.

The AI call happens **server-side only** — the browser never talks to the AI provider directly, so the API key is never exposed to the client.

## Tech stack

- React + Vite
- Vercel serverless function (`api/recommend.js`)
- [Groq API](https://console.groq.com) (Llama 3.3 70B) — free tier, OpenAI-compatible

## Running locally

```bash
npm install
npm run dev
```

The frontend will run, but `/api/recommend` needs a Vercel dev environment (or the Vercel CLI: `vercel dev`) to actually execute the serverless function locally.

## Environment variables

| Name | Description |
|---|---|
| `GROQ_API_KEY` | Your API key from [console.groq.com/keys](https://console.groq.com/keys) |

Set this in Vercel under Project Settings → Environment Variables, or in a local `.env` file (already git-ignored) for local testing.

## Deploying

1. Push this repo to GitHub.
2. Import it into [Vercel](https://vercel.com) — it auto-detects the Vite build settings.
3. Add `GROQ_API_KEY` as an environment variable before or after the first deploy.
4. Deploy. `api/recommend.js` is automatically picked up as a serverless function.

## Project structure

```
├── api/
│   └── recommend.js     # Serverless function — calls the AI API server-side
├── src/
│   ├── App.jsx           # Main UI: catalog, search input, results rendering
│   └── main.jsx          # React entry point
├── index.html
├── package.json
└── vite.config.js
```

## Notes

- The catalog (`PRODUCTS` in `App.jsx`) is static sample data — 10 items for demo purposes.
- The backend validates every AI-returned product ID against the real catalog before rendering, so a hallucinated ID can't break the UI.
- Errors (rate limits, malformed AI responses, network failures) are surfaced explicitly in the UI rather than failing silently.
