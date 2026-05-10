# Traveloop

AI-powered personalized travel planning platform built as a production-style MVP for the Odoo x KAHE Hackathon 2026.

---

## Overview

Traveloop helps users create smart, budget-aware, AI-assisted travel itineraries with collaborative planning, public sharing, budget visualization, and itinerary exports.

The platform combines modern frontend architecture, secure backend systems, and AI-generated travel recommendations into a clean and scalable travel planning experience.

---

## Features

- AI-powered itinerary generation
- Budget-aware travel planning
- Multi-stop itinerary management
- Activity and expense tracking
- Public trip sharing
- PDF itinerary export
- Responsive dark-mode UI
- Supabase authentication
- Secure Row Level Security (RLS)
- PostgreSQL relational database design
- Budget visualization with charts
- Smart travel insights
- Mock AI fallback system
- Production-ready scalable architecture

---

## Tech Stack

### Frontend
- Next.js 15 App Router
- TypeScript
- Tailwind CSS
- ShadCN-style UI Components
- Framer Motion
- Zustand
- React Hook Form
- Zod Validation

### Backend
- Supabase PostgreSQL
- Supabase Authentication
- Row Level Security (RLS)

### AI Layer
- OpenAI-compatible AI integration
- Structured itinerary generation
- Mock AI fallback system

### Additional Libraries
- Recharts
- jsPDF

---

## Project Architecture

### Frontend
Handles:
- Authentication UI
- Trip dashboard
- AI itinerary generation
- Budget analytics
- Responsive design
- Public share pages

### Backend
Handles:
- User authentication
- Database operations
- Row Level Security
- Shared itinerary access
- Trip data persistence

### AI System
Handles:
- Personalized itinerary generation
- Mood-aware planning
- Budget-sensitive recommendations
- Structured activity generation

---

## Database Schema

The Supabase schema includes:

- `users`
- `trips`
- `trip_stops`
- `activities`
- `budget_breakdown`
- `shared_trips`
- `ai_generated_plans`

All tables use:
- relational integrity
- cascading deletes
- secure RLS policies
- indexed queries for scalability

---

## Setup Instructions

### 1. Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/odoo-hackathon-2026.git
cd odoo-hackathon-2026
```

---

### 2. Install Dependencies

```bash
npm install
```

---

### 3. Configure Environment Variables

Create:

```bash
.env.local
```

Copy contents from:

```bash
.env.example
```

Add:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000

NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY

MOCK_AI=true

# Optional when MOCK_AI=false
OPENAI_API_KEY=YOUR_OPENAI_KEY
OPENAI_MODEL=gpt-5.4-mini
```

---

### 4. Configure Database

Open Supabase SQL Editor and run:

```bash
supabase/schema.sql
```

---

### 5. Start Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## Demo Flow

1. Sign up or log in
2. Create a new trip
3. Add destinations and stops
4. Add activities and expenses
5. Generate AI itinerary
6. Apply generated travel plan
7. Analyze budget insights
8. Export itinerary as PDF
9. Share public trip link

---

## Security

Traveloop uses:
- Supabase Authentication
- Secure Row Level Security (RLS)
- Owner-scoped trip access
- Protected shared itinerary RPCs
- Environment variable isolation

Sensitive keys are excluded using `.gitignore`.

---

## Deployment

Recommended deployment platform:

- Vercel

Deployment steps:
1. Push repository to GitHub
2. Import project into Vercel
3. Add environment variables
4. Deploy production build

Set:

```env
NEXT_PUBLIC_APP_URL=https://your-production-domain.com
```

for proper auth redirects and public share links.

---

## Screenshots

### Dashboard
![Dashboard](./screenshots/dashboard.png)

### AI Generator
![AI Generator](./screenshots/ai-generator.png)

### Budget Insights
![Budget](./screenshots/budget.png)

### Shared Itinerary
![Shared](./screenshots/shared.png)

---

## Hackathon Context

Traveloop was built as a production-style MVP during the Odoo x KAHE Hackathon 2026 with a focus on:

- scalable architecture
- secure backend design
- AI-assisted planning
- polished UI/UX
- real-world deployment readiness

---

## Future Scope

- Real-time collaborative planning
- Offline itinerary access
- AI recommendation refinement
- Smart hotel integrations
- Flight API integration
- Expense prediction engine
- Group travel management
- Mobile application release

---

## Authors

### Harsha Vardhan
Project Lead, Backend, AI Integration, Architecture

Built for:
Odoo x KAHE Hackathon 2026

---