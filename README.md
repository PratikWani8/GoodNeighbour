<p align="center">
  <img src="./assets/gn.png" alt="GoodNeighbour — Stronger Neighbourhoods. Smarter Communities." width="520" />
  <h1 align="center">Good Neighbour</h1>
</p>

<p align="center">
  <strong>Stronger Neighbourhoods. Smarter Communities.</strong><br/>
  An AI-powered hyperlocal community assistance platform connecting neighbours who need everyday support with nearby volunteers, shared resources, and local events.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React%2019%20%7C%20Vite%20%7C%20Tailwind-FF671A?style=flat-square" alt="Frontend Stack" />
  <img src="https://img.shields.io/badge/Backend-Express%205%20%7C%20MongoDB%20%7C%20Socket.IO-171717?style=flat-square" alt="Backend Stack" />
  <img src="https://img.shields.io/badge/AI%20Service-FastAPI%20%7C%20Pydantic%20-269B65?style=flat-square" alt="AI Service Stack" />
</p>

---

## Overview

**GoodNeighbour** helps local communities coordinate everyday, non-emergency assistance with privacy-first location handling, deterministic and explainable volunteer matching, and real-time collaboration:

- **Help Request Lifecycle:** Create, filter, and manage requests across statuses (`Open → Matching → Accepted → In Progress → Completed`, plus `Cancelled` and `Disputed`) with atomic single-volunteer acceptance.
- **Explainable AI Volunteer Matching:** Ranks eligible nearby volunteers using a transparent, auditable scoring model with plain-language recommendations.
- **Interactive Neighborhood Map:** Powered by **React Leaflet + OpenStreetMap** and **MongoDB `2dsphere` GeoJSON** queries, showing approximate public locations for requests, resources, events, and opted-in volunteers.
- **Community Resource Sharing:** Give, donate, lend, and borrow tools, books, furniture, electronics, and mobility aids with pickup/return tracking.
- **Community Events:** Create local cleanups, plantation drives, and workshops with capacity-enforced registration and participant reminders.
- **Multilingual AI Assistant:** Supports **English**, **Hindi**, and **Marathi** natural-language queries, retrieving real records from MongoDB and previewing request drafts before publishing.
- **Real-Time Messaging & Notifications:** JWT-authenticated **Socket.IO** rooms for private one-to-one conversations and persistent notification delivery.
- **Trust, Safety & Moderation:** User reporting, blocking controls, peer reviews, live **Recharts** impact analytics, and a role-protected `Admin/Moderator` console with audit logging.

---

## System Architecture

```text
┌────────────────────────┐       REST (/api/v1) + Socket.IO       ┌──────────────────────────────┐
│   React + Vite Client  │ ─────────────────────────────────────► │  Node.js / Express Backend   │
│      (client/)         │ ◄───────────────────────────────────── │          (server/)           │
└────────────────────────┘                                        └──────────────┬───────────────┘
                                                                                 │
                                                     ┌───────────────────────────┴───────────────────────────┐
                                                     ▼                                                       ▼
                                      ┌──────────────────────────────┐                        ┌──────────────────────────────┐
                                      │     MongoDB (Mongoose)       │                        │   Python FastAPI AI Service  │
                                      │  GeoJSON 2dsphere + Indexes  │                        │         (ai-service/)        │
                                      └──────────────────────────────┘                        └──────────────┬───────────────┘
                                                                                                             │
                                                                                                             ▼
                                                                                              ┌──────────────────────────────┐
                                                                                              │  Gemini (Primary) / Groq     │
                                                                                              │  + Deterministic Fallback    │
                                                                                              └──────────────────────────────┘
```

- All LLM calls stay strictly server-side (`server/` → `ai-service/`); no API keys are ever exposed to the browser.
- **MongoDB** remains the single source of truth for application state, authorization, and analytics.

---

## Deterministic Volunteer Matching Engine

Before scoring, hard eligibility filters verify active account status, opted-in volunteer discovery, configured service radius, skill/category alignment, and schedule compatibility. Eligible candidates are scored on a `0–100` scale:

```text
Match Score = 35% Skill Fit + 25% Availability Fit + 20% Distance Fit + 10% Language Fit + 10% Preference Fit
```

> Match scores are compatibility indicators designed to explain recommendations—never probabilities or safety guarantees. If the external LLM provider or AI service is unavailable, deterministic matching continues seamlessly.

---

## Project Structure

```text
GoodNeighbour/
├── assets/
│   └── gn.png                  # Brand banner used in documentation
├── client/                     # React 19 + TypeScript + Vite + Tailwind CSS frontend
├── server/                     # Node.js + Express 5 + TypeScript + MongoDB + Socket.IO API
├── ai-service/                 # Python FastAPI + Pydantic matching & multilingual NLP service
├── docker-compose.yml          # Local multi-service container orchestration
├── DEPLOYMENT.md               # Google Cloud Run + MongoDB Atlas deployment guide
└── README.md
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`client/`)** | React 19, TypeScript, Vite, Tailwind CSS, React Router, Framer Motion, Lucide React, Recharts, React Leaflet, Axios, Socket.IO Client |
| **Backend (`server/`)** | Node.js, Express 5, TypeScript, MongoDB, Mongoose, JWT, bcryptjs, Socket.IO, Zod, Helmet, Express Rate Limit, Multer, Cloudinary |
| **AI Service (`ai-service/`)** | Python 3.13, FastAPI, Uvicorn, Pydantic v2, httpx, Gemini API, Groq API |
| **Testing** | Vitest, Supertest, `mongodb-memory-server`, React Testing Library, Pytest |

---

## Getting Started

### Option 1: Run with Docker Compose

```bash
docker compose up --build
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000` (`/health`, `/api/v1/docs`)
- **AI Service:** `http://localhost:8000` (`/health`)
- **MongoDB:** `mongodb://localhost:27017/goodneighbour`

### Option 2: Run Services Locally

#### 1. Configure Environment Variables

Copy each template into its respective directory (never commit real `.env` files):

- `client/.env.example` → `client/.env`
- `server/.env.example` → `server/.env`
- `ai-service/.env.example` → `ai-service/.env`

#### 2. Start the AI Service (`ai-service/`)

```bash
cd ai-service
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

#### 3. Start the Backend API (`server/`)

Ensure MongoDB is running locally (or start only MongoDB via `docker compose up -d mongodb`):

```bash
cd server
pnpm install
pnpm run dev
```

Optional local demo seed (development only; guarded against production):

```bash
cd server
pnpm run seed
```

#### 4. Start the Frontend (`client/`)

```bash
cd client
pnpm install
pnpm run dev
```

---

## Automated Tests

| Suite | Command | Coverage |
| :--- | :--- | :--- |
| **AI Service (Pytest)** | `cd ai-service && .\.venv\Scripts\pytest -v` | Health check, Haversine distance, weighted ranking & hard filters, missing signals, multilingual parsing, LLM failure fallbacks |
| **Backend API (Vitest + Supertest)** | `cd server && pnpm run test` | Auth, geospatial queries, matching, atomic acceptance, completion & reviews, resource exchanges, event capacity, notification ownership, admin RBAC |
| **Frontend (Vitest + RTL)** | `cd client && pnpm run test` | Login validation, `ProtectedRoute` redirects, help request matching UI, resource requests, event registration |

---

## Privacy & Safety Notice

GoodNeighbour is designed for everyday, non-emergency community assistance. Public views expose only approximate neighbourhood coordinates—exact addresses and contact details remain private until explicit user consent. For medical, fire, or urgent safety emergencies, always contact local emergency services.