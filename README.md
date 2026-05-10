# Traveloop

AI powered personalized travel planning platform built for a production-style hackathon demo.

## Stack

- Next.js 15 App Router, TypeScript, Tailwind CSS, ShadCN-style UI
- Supabase Auth + PostgreSQL
- OpenAI Responses API with a mock AI fallback for structured itinerary generation
- Zustand, React Hook Form, Zod
- Recharts, Framer Motion, jsPDF

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env.local` from `.env.example`:

```bash
cp .env.example .env.local
```

3. Add Supabase credentials and choose AI mode:

```bash
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
MOCK_AI=true

# Optional when MOCK_AI=false
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-5.4-mini
```

4. In Supabase SQL Editor, run:

```bash
supabase/schema.sql
```

5. Start development:

```bash
npm run dev
```

## Supabase Notes

The schema creates:

- `users`
- `trips`
- `trip_stops`
- `activities`
- `budget_breakdown`
- `shared_trips`
- `ai_generated_plans`

RLS is enabled for every table. Trip data is owner-scoped, and public share pages read through the `get_shared_trip_by_token` security-definer RPC.

## Demo Flow

1. Sign up or log in.
2. Create a trip with dates and a target budget.
3. Add city stops, drag to reorder, and add activities.
4. Open Budget to see charts and smart insights.
5. Open AI Generator, choose mood, generate a plan, and apply it.
6. Click Share to copy a public read-only itinerary link.
7. Click PDF to export a polished itinerary.

## Deployment

Deploy on Vercel with the same environment variables. Set `NEXT_PUBLIC_APP_URL` to the production URL so share links and auth redirects resolve correctly.
