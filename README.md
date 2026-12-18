# MockAI — AI-Powered Mock Interview Platform (MERN Stack)

A full-stack, production-grade SaaS Mock Interview Platform built with **MongoDB, Express.js, React.js (Vite + Tailwind CSS), and Node.js** using **JavaScript (ES Modules)** throughout both `/client` and `/server`.

---

## Key Features

- **Two Specialized Interview Modes:**
  - **Resume-Based Interview:** Upload PDF/DOCX resumes (max 5MB). Server extracts raw text (`pdf-parse` / `mammoth`) and parses skills, projects, experience, and education so the AI interviewer probes your actual work.
  - **Domain-Based Interview:** Curated tracks (`Java Developer`, `Python Developer`, `DevOps Engineer`, `Software Engineer`, `HR Interview`) with difficulty-tagged MongoDB question banks and adaptive follow-up probing.
- **Bilingual Voice & Text Fallback:** Supports **English (`en-US`)** and **Hindi (`hi-IN`)** via native Web Speech API (`SpeechRecognition` & `speechSynthesis`) plus an instant toggleable text fallback.
- **5-Point Pre-Interview Technical Check:** Enforces Desktop/Laptop browser check (`>= 1024px` + `getDisplayMedia`), network latency ping, live webcam preview, Web Audio `AnalyserNode` microphone level meter, and explicit screen-sharing consent.
- **Privacy-First Browser Proctoring:** Tracks `visibilitychange`, `window.blur`, and `MediaStreamTrack.onended`. Automatically pauses the timer and locks the room if screen share or camera/mic stops mid-session. **Zero raw video or audio files are ever uploaded or stored.**
- **Structured Evaluation Reports:** Weighted 5-axis rubric (`Technical Knowledge 35%`, `Problem Solving 25%`, `Answer Relevance 20%`, `Communication 10%`, `Professionalism 10%`), Recharts radar chart, strengths/weaknesses, question-by-question feedback, and neutral session indicators.
- **Admin Control Center:** Analytics overview, Domain & Question Bank CRUD, Subscription Plan & Free Trial configuration, User credit/status management, and Landing Page / Resume AI prompt configuration.

---

## Project Structure

```text
/
├── client/                  # React + Vite + Tailwind CSS frontend (ES Modules)
│   └── src/
│       ├── components/      # common, interview, dashboard, admin
│       ├── context/         # AuthContext, MediaStreamContext
│       ├── hooks/           # useSpeechRecognition, useTextToSpeech, useProctoring
│       ├── pages/           # Landing, Login, Register, Dashboard, TechCheck, Room, Report, Admin
│       └── services/        # api.js (Axios + JWT), socket.js (Socket.io-client)
├── server/                  # Node.js + Express + Mongoose + Socket.io backend (ES Modules)
│   ├── config/              # db.js
│   ├── controllers/         # auth, student, resume, interview, admin, payment
│   ├── middleware/          # authMiddleware, uploadMiddleware, errorMiddleware
│   ├── models/              # 9 normalized Mongoose schemas
│   ├── routes/              # REST API routes
│   ├── services/            # aiService, resumeParser, paymentService
│   ├── sockets/             # interviewSocket.js
│   └── utils/               # seed.js
└── README.md
```

---

## Environment Variables (`/server/.env`)

Copy `server/.env.example` to `server/.env` and configure:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/mockai_interview_platform
JWT_SECRET=replace_with_a_strong_64_char_random_secret_string
JWT_EXPIRES_IN=7d

# AI Provider: gemini | openai | mock
# Leaving LLM_API_KEY empty uses the built-in deterministic fallback adapter for local development.
LLM_PROVIDER=gemini
LLM_MODEL=gemini-2.5-flash
LLM_API_KEY=

# Payment Gateway (Test Mode): razorpay | stripe | test_sandbox
PAYMENT_GATEWAY=razorpay
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

---

## Setup, Seed & Run Instructions

### 1. Install Dependencies
```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 2. Configure Environment & Seed Database
Ensure MongoDB is running locally (or point `MONGODB_URI` to MongoDB Atlas), then seed the initial Admin user, 5 Job Domains (60 questions), 3 Subscription Plans (including Free Trial), and `PlatformConfig`:
```bash
cd server
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm run seed
```

**Default Seeded Admin Credentials:**
- **Email:** `admin@mockai.com`
- **Password:** `Admin@123`

### 3. Run Development Servers
Open two terminals:
```bash
# Terminal 1 — Express + Socket.io API (http://localhost:5000)
cd server
npm run dev

# Terminal 2 — Vite React Client (http://localhost:5173)
cd client
npm run dev
```

### 4. Production Frontend Build
```bash
cd client
npm run build
```
