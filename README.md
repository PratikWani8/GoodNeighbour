# GoodNeighbour

**Stronger Neighbourhoods. Smarter Communities.**

GoodNeighbour is an AI-powered hyperlocal community assistance platform connecting neighbours who need everyday help with nearby volunteers, shared resources, and community events.

## Architecture

- **`client/`**: React 19 + TypeScript + Vite + Tailwind CSS + Framer Motion + React Router + React Leaflet + Recharts + Socket.IO Client
  - Preserves the public landing page (`/`), `/privacy`, `/terms`, `/trust-and-safety`, and connects `/login` and `/get-started` to `/app/*`.
- **`server/`**: Node.js + Express 5 + TypeScript + MongoDB/Mongoose + JWT + bcrypt + Socket.IO + Zod + Helmet
  - Versioned API at `/api/v1` (`/api/v1/docs` lists endpoints; `/health` reports server health).
- **`ai-service/`**: Python FastAPI + Pydantic + deterministic matching engine + Gemini (primary) / Groq (optional) LLM integration with automatic deterministic fallback.

## Deterministic Volunteer Matching Formula

```
Match Score = 35% Skill Fit + 25% Availability Fit + 20% Distance Fit + 10% Language Fit + 10% Preference Fit
```

Hard eligibility filters enforce active account status, opted-in volunteer discovery, skill/category alignment, service radius, and schedule compatibility. Scores represent compatibility indicators—never probabilities or safety guarantees.

## Local Development Setup

1. **Copy environment templates:**
   - `client/.env.example` → `client/.env`
   - `server/.env.example` → `server/.env`
   - `ai-service/.env.example` → `ai-service/.env`

2. **Start MongoDB** (local MongoDB or `docker compose up -d mongodb`).

3. **Run the AI Service:**
   ```powershell
   cd ai-service
   .\.venv\Scripts\uvicorn app.main:app --reload --port 8000
   ```

4. **Run the Backend API:**
   ```powershell
   cd server
   pnpm run dev
   ```

5. **Optional Local Demo Seed (development only):**
   ```powershell
   cd server
   pnpm run seed
   ```

6. **Run the Frontend:**
   ```powershell
   cd client
   pnpm run dev
   ```

## Automated Test Suites

- **AI Service (Pytest):**
  ```powershell
  cd ai-service
  .\.venv\Scripts\pytest -v
  ```
- **Backend API (Vitest + Supertest + MongoMemoryServer):**
  ```powershell
  cd server
  pnpm run test
  ```
- **Frontend UI (Vitest + React Testing Library):**
  ```powershell
  cd client
  pnpm run test
  ```

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for Google Cloud Run and MongoDB Atlas deployment instructions.
