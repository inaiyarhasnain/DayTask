# DayTask — Time-Blocked Daily Planner & Personal Life Hub

**Live Demo:** https://daytask-808523907959.us-central1.run.app  
**Owner:** Naiyar Hasnain ([inaiyarhasnain.me](https://inaiyarhasnain.me))

DayTask is a production-ready, full-stack daily planner and personal productivity web application built with **Java 17 (Spring Boot + Spring Security + JPA + H2)** and **TypeScript + React (Vite)**, packaged as a single deployable Docker container for **Google Cloud Run**.

---

## Key Features

- **Unified Animated Landing Page & Product Showcase**
  - Custom geometric SVG logo & zero-emoji icon system
  - White, stone-gray, and warm cream editorial palette with light sage green and light burgundy accents, plus automatic light/dark mode
  - Scroll-driven top progress bar (`animation-timeline: scroll()`), 3D perspective card tilt with specular spotlight, and an all-in-one **Hero Showcase Animation** (`Capture` → `Time-Block` → `Execute` → `Reflect`)
  - Interactive 4-step **How It Works** walkthrough, **Features**, **Pricing** (`Starter $0`, `Pro $8/mo`, `Team $18/seat`), **Contact** form, and **Footer** with owner social handles
- **Daily & Weekly Time-Blocked Planning**
  - **Top 3 Priorities** spotlight automatically surfacing active high-priority tasks for today
  - **Daily List** & **Weekly Time-Block Board** (Monday–Sunday columns with remaining workload totals)
  - **Waiting List** unscheduled backlog with one-click **Schedule Today**
  - **Time Blocking & Durations** (`startTime` + `estimatedMinutes` from `15m` to `4h`)
  - **Daily Notes & Reflection** auto-saved per date
- **12 Life Spaces**
  - Dedicated spaces for **Job**, **Study**, **Planning**, **Travel**, **Tour**, **Foods**, **Favourite Things**, **Social**, **Health**, **Personal**, **Errands**, and **General**
- **Authentication & Authorization**
  - Unified **Sign In** / **Sign Up (Start with Free)** modal supporting **Google**, **GitHub**, **Email**, and **Mobile Number**
  - Spring Security + BCrypt password hashing + signed HMAC-SHA256 JWT Bearer tokens (`Authorization: Bearer <token>`)
  - Per-user task isolation (`401 Unauthorized` when unauthenticated, `403 Forbidden` across users)

---

## Project Structure

- `backend/` — Spring Boot 3 REST API (`/api/auth/**`, `/api/tasks/**`), Spring Security + JWT filter, JPA entities (`AppUser`, `Task`), Bean Validation, and persistent H2 storage (`./data/tasksdb`).
- `frontend/` — TypeScript + React 19 + Vite 6 application with accessible native `<dialog>` modals, `:user-invalid` form validation, and responsive layout.
- `Dockerfile` & `docker-compose.yml` — Multi-stage build bundling the React frontend into the Spring Boot JAR on port `8080`.

---

## Run Locally

### Option 1: Docker (Single Container)

```powershell
docker compose up -d --build
```

Open `http://localhost:8080`.

### Option 2: Local Development

```powershell
# Terminal 1 — Backend (port 8080)
cd backend
mvn spring-boot:run

# Terminal 2 — Frontend (port 5173)
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Deploy to Google Cloud Run

```powershell
gcloud run deploy daytask `
  --source . `
  --region us-central1 `
  --allow-unauthenticated `
  --port 8080
```
