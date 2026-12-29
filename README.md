# RESUMEX AI — Intelligent ATS Resume Analyzer

> **Smarter Resumes. Better Careers.**

RESUMEX AI is a full-stack ATS resume analyzer that lets users upload PDF, DOCX, or TXT resumes (or paste text), compare them against target job descriptions, inspect transparent 100-point compatibility scores, detect missing keywords, review section-by-section diagnostics, refine wording without fabricating facts, track score history, and export professional PDF reports.

---

## Key Features

- **Secure Multi-Format Resume Parsing**: PyMuPDF (PDF + layout, table, multi-column, image, glyph, header/footer detection), `python-docx` (DOCX + table/header detection), plain TXT, and optional Tesseract OCR for scanned PDFs.
- **Zero Permanent File Storage**: Uploaded files are validated via extension + magic-byte checks, parsed in temporary storage, and permanently deleted immediately after extraction.
- **Transparent 100-Point Weighted Scoring**:
  - ATS Parsing & Formatting: `20 pts` (`25 pts` without JD)
  - Resume Structure: `15 pts` (`19 pts` without JD)
  - Skills Relevance: `20 pts` (`25 pts` without JD)
  - Job Description Keyword Matching: `20 pts` (*omitted* without JD)
  - Experience & Project Relevance: `15 pts` (`19 pts` without JD)
  - Readability & Content Quality: `10 pts` (`12 pts` without JD)
- **Honest AI Provider Abstraction**: Supports OpenAI-compatible APIs (`OPENAI_API_KEY`, including OpenAI/Groq/OpenRouter) or Google Gemini (`GEMINI_API_KEY`). If no API key is set, the platform gracefully runs deterministic rule-based scoring and cleanup while clearly disclosing processing mode.
- **Anti-Fabrication Guardrails**: Prompts prohibit inventing degrees, certifications, employers, skills, or metrics.
- **Semantic Job Matching**: Uses Sentence Transformers (`all-MiniLM-L6-v2`) when installed & enabled (`ENABLE_SENTENCE_TRANSFORMERS=true`), with automatic TF-IDF n-gram cosine similarity fallback for lightweight deployments.
- **User Dashboard & Authentication**: bcrypt password hashing, signed JWT auth, guest preview mode, analysis history, Recharts score trends, account settings, and ReportLab PDF report export.

---

## Project Structure

```text
AiWebPortAna/
├── backend/
│   ├── alembic/                  # Database migrations
│   ├── app/
│   │   ├── api/                  # FastAPI routers (auth, resume, health)
│   │   ├── services/             # Parser, NLP engine, scorer, AI service, PDF reports
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── security.py
│   ├── tests/                    # Automated pytest suite
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── requirements-ml.txt       # Optional Sentence Transformers extra
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/client.js         # Axios API client with JWT interceptor
│   │   ├── components/           # Reusable UI components
│   │   ├── context/              # AuthContext & ToastContext
│   │   └── pages/                # Landing, Analyzer, Dashboard, Results, Improve, Auth, Legal
│   ├── vercel.json
│   └── .env.example
├── docker-compose.yml
├── render.yaml
└── README.md
```

---

## Local Development Setup

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
# Edit .env if adding OPENAI_API_KEY or GEMINI_API_KEY
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

API docs are served at `http://127.0.0.1:8000/api/docs`.
Health check: `http://127.0.0.1:8000/api/health`.

### 2. Frontend (React + Vite + Tailwind)

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies `/api` to `http://127.0.0.1:8000`.

### 3. Run Automated Tests

```powershell
cd backend
pytest -v
```

---

## Optional AI Provider Configuration

Set in `backend/.env` (never place API keys in `frontend/.env`!):

**Option A — OpenAI / Groq / OpenAI-compatible:**
```env
AI_PROVIDER=openai
OPENAI_API_KEY=your-key-here
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

**Option B — Google Gemini:**
```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your-key-here
GEMINI_MODEL=gemini-2.0-flash
```

**Option C — Rule-based only (default):**
```env
AI_PROVIDER=none
```

---

## Production Deployment

### 1. Database (Supabase PostgreSQL)
1. Create a free Supabase project at [supabase.com](https://supabase.com).
2. Copy the PostgreSQL connection string (**Pooler / Transaction or Session URI**).
3. Run migrations from `backend/` pointing `DATABASE_URL` to your Supabase URI:
   ```bash
   DATABASE_URL="postgresql://..." alembic upgrade head
   ```

### 2. Backend (Render or Railway)
1. Push this repo to GitHub.
2. On **Render**, choose **New → Blueprint** (uses `render.yaml`) or **Web Service** with root directory `backend` and Dockerfile runtime.
3. Configure environment variables:
   - `ENVIRONMENT=production`
   - `DATABASE_URL=<Supabase PostgreSQL URI>`
   - `JWT_SECRET_KEY=<random 48-byte URL-safe string>`
   - `CORS_ORIGINS=https://your-frontend.vercel.app`
   - Optional: `AI_PROVIDER`, `OPENAI_API_KEY` or `GEMINI_API_KEY`
4. Render's Dockerfile runs `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}` automatically.

### 3. Frontend (Vercel)
1. Import the GitHub repo in **Vercel**.
2. Set **Root Directory** to `frontend`.
3. Add environment variable:
   - `VITE_API_BASE_URL=https://your-backend.onrender.com`
4. Deploy. `vercel.json` handles SPA routing and security headers automatically.

---

## API Endpoints Summary

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/health` | Public | Health check, DB status, AI config status |
| `POST` | `/api/auth/register` | Public | Create user account & return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate & return JWT |
| `GET` | `/api/auth/me` | JWT | Fetch current user profile |
| `PATCH` | `/api/auth/me` | JWT | Update profile name |
| `DELETE` | `/api/auth/me` | JWT | Delete account & all history |
| `POST` | `/api/resume/upload` | Public | Parse PDF/DOCX/TXT (temp file deleted immediately) |
| `POST` | `/api/resume/analyze` | Optional JWT | Run ATS analysis (guest preview or saved) |
| `POST` | `/api/resume/improve` | JWT | Rewrite section (AI or rule-based fallback) |
| `GET` | `/api/resume/history` | JWT | List user's saved analysis history |
| `GET` | `/api/resume/{id}` | JWT | Retrieve full saved analysis report |
| `DELETE` | `/api/resume/{id}` | JWT | Delete a saved analysis |
| `GET` | `/api/resume/{id}/report` | JWT | Download formatted PDF report |

---

## Privacy & Limitations Disclaimer

- Original uploaded resume binaries are **never** stored permanently by default.
- When an external AI provider is enabled, resume text snippets are sent over HTTPS to that provider. This is explicitly disclosed on every analysis result and exported PDF.
- ATS scores are transparent heuristic estimates and **do not** guarantee shortlisting or predict hiring decisions.
