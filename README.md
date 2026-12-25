# PracticalAI — AI-Powered Practical Assignment Solver

PracticalAI is a full-stack academic SaaS web application built for B.Tech and Computer Science students. Students can upload practical lab assignments in **PDF**, **DOCX**, **JPG**, or **PNG** format, review extracted questions, and generate structured AI solutions powered by the **Google Gemini API**.

## Supported Subjects

- Python Programming
- NumPy & Pandas
- Data Analytics
- Machine Learning
- Computer Vision & OpenCV
- SQL & DBMS
- Basic Statistics
- Orange Data Mining Practicals

## Tech Stack

- **Frontend:** React.js, Vite, Tailwind CSS, shadcn/ui-style components, Lucide React
- **Backend:** Python, FastAPI, PyMuPDF (`fitz`), `python-docx`, `pytesseract` (OCR), Pillow
- **AI:** Google Gemini API (`google-genai` SDK with structured JSON output)

## Project Structure

```text
d:\project
├── backend/
│   ├── main.py                        # FastAPI app & /api/health, /api/upload, /api/solve
│   ├── requirements.txt               # Python dependencies
│   ├── .env.example                   # Environment variable template
│   └── services/
│       ├── __init__.py
│       ├── document_processor.py      # Validation, PDF/DOCX/OCR extraction, question splitting
│       └── ai_solver.py               # Gemini API integration & structured solution schema
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js                 # Vite config with /api proxy to localhost:8000
│   └── src/
│       ├── App.jsx
│       ├── components/                # Navbar, Footer, UI primitives
│       ├── data/subjects.js
│       ├── pages/                     # Landing, Dashboard, Processing, Solutions, History
│       └── services/api.js
└── README.md
```

## Prerequisites

1. **Node.js** 18+
2. **Python** 3.10+
3. **Google Gemini API Key** (from Google AI Studio)
4. **Tesseract OCR** (optional, required only for scanned PDFs and JPG/PNG image OCR)
   - On Windows, install Tesseract OCR and either add it to `PATH` or set `TESSERACT_CMD` in `backend/.env`.

## Setup & Running Locally

### 1. Backend Setup (FastAPI)

```powershell
cd d:\project\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

*(If PowerShell blocks `Activate.ps1` with "running scripts is disabled on this system", either run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, use `.\.venv\Scripts\activate.bat` in Command Prompt, or invoke `.\.venv\Scripts\python.exe` directly without activating.)*

Then install dependencies and configure `.env`:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend\.env` and add your Gemini API key:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Start the FastAPI server (works with or without activating `.venv`):

```powershell
.\.venv\Scripts\uvicorn.exe main:app --reload --port 8000
```

### 2. Frontend Setup (React + Vite)

```powershell
cd d:\project\frontend
npm.cmd install
npm.cmd run dev
```

*(Note: Use `npm.cmd` in Windows PowerShell if `npm.ps1` script execution is restricted.)*

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://localhost:8000`.

## API Endpoints

- `GET /api/health` — Returns backend health status and whether `GEMINI_API_KEY` is configured.
- `POST /api/upload` — Accepts `multipart/form-data` (`file`, `subject`), validates type and size (15 MB max), extracts text, and returns numbered questions without permanently storing files.
- `POST /api/solve` — Accepts selected questions and returns structured solutions (`question_number`, `original_question`, `question_type`, `explanation`, `solution_steps`, `code`, `expected_output`, `required_libraries`, `important_concepts`, `practical_instructions`, `assumptions`).

## Security & Reliability Notes

- `GEMINI_API_KEY` is read strictly on the backend from environment variables and never exposed to the frontend.
- Uploaded files are processed in memory and not saved permanently on the server.
- Generated code is never executed on the backend server.
- The AI solver is instructed never to fabricate numerical outputs or claim code execution, and to explicitly list missing datasets or images in `assumptions`.
