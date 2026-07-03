# ⚡ API Forge

**An AI-powered SaaS platform that allows developers to instantly scaffold, generate, and deploy live mock APIs using natural language.**

API Forge eliminates the frontend bottleneck. Instead of spending days writing boilerplate Express code and dummy JSON data, developers can describe what they need in plain English. The platform leverages Google Gemini to spin up a live, cached mock server in seconds.

**What is it?** A platform where you type a prompt (e.g., *"E-commerce API with laptops"*), and it instantly generates real, consumable API endpoints.
**What problem does it solve?** It unblocks frontend engineers, allowing them to integrate and build UIs immediately without waiting for backend teams to finish building the actual APIs.

## 💻 Tech Stack

### Frontend
*   **Framework:** React (Vite) + TypeScript
*   **Styling & UI:** Tailwind CSS, Framer Motion (premium animations), Lucide React (iconography)
*   **State Management:** Zustand (Client State / Auth), React Query (Server State / Caching / Background Fetching)

### Backend
*   **Environment & Framework:** Node.js + Express.js + TypeScript
*   **Database:** MongoDB (via Mongoose)
*   **Caching Layer:** Redis via Upstash
*   **AI Engine:** Google Gemini

## 🧠 Architecture & Logical Flow

### Phase A: Generation (The AI Brain)
1. User submits a natural language prompt via the React frontend.
2. The Express backend wraps the prompt with strict system instructions and sends it to the Gemini LLM.
3. The LLM outputs strictly formatted JSON containing endpoints, methods, and mock data.
4. The backend parses this data and persists it in MongoDB across `Project`, `Endpoint`, and `MockData` collections.
5. The frontend UI updates instantly with the newly scaffolded architecture.

### Phase B: The Dynamic Routing Engine
When a developer makes a request to their newly generated mock API:
*   **Wildcard Routing:** Hits a dynamic `router.all('/api/mock/:projectId/:routePath')` endpoint.
*   **The Cache Check:** The controller checks Redis. On a **Cache Hit**, data returns in ~5ms.
*   **The Fallback:** On a **Cache Miss**, it queries MongoDB, returns the payload, and asynchronously populates the Redis cache with a 1-hour TTL.
*   **AI-Proofing:** Built-in sanitization strips accidental LLM hallucinations (like leading slashes or malformed JSON blocks).

## 🛠️ Technical Highlights

*   **Fault-Tolerant Distributed Caching:** Implements a Circuit Breaker pattern. If the Redis server drops, the system silently falls back to MongoDB. The user never notices a failure.
*   **Intelligent Cache Invalidation:** Caches are strictly for read-heavy `GET` requests. Any `POST`/`PUT`/`DELETE` request dynamically intercepts, updates MongoDB, and flushes the specific Redis route cache to ensure data integrity.
*   **Dual Rate-Limiting:** Protects expensive LLM calls. Standard mock routes allow 100 req/15min, while the AI generation route is strictly capped at 10 req/hour using `express-rate-limit`.
*   **Observability & Analytics:** Custom Express middleware logs latency, status codes, and IP addresses for every mock request, streaming time-series data to the frontend dashboard.

## ⚙️ Local Development

### Prerequisites
*   Node.js (v18+)
*   Docker & Docker Compose (optional, for local DB/Redis)
*   MongoDB URI, Upstash Redis URL, and Google Gemini API Key

### Installation

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/Harryy2603/API-Forge.git](https://github.com/Harryy2603/API-Forge.git)
   cd API-Forge