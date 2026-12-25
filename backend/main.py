import os
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv(Path(__file__).resolve().parent / ".env")

from services.ai_solver import AISolverError, solve_questions  # noqa: E402
from services.document_processor import (  # noqa: E402
    DocumentProcessingError,
    identify_questions,
    process_document,
)

app = FastAPI(
    title="PracticalAI API",
    description="AI-Powered Practical Assignment Solver Backend",
    version="1.0.0",
)

allowed_origins_raw = os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
)
allowed_origins = [origin.strip() for origin in allowed_origins_raw.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TextUploadRequest(BaseModel):
    text: str = Field(..., min_length=1)
    subject: str = "Auto-detect"
    title: Optional[str] = "Pasted Assignment"


class QuestionInput(BaseModel):
    question_number: int = Field(..., ge=1)
    text: str = Field(..., min_length=1)


class SolveRequest(BaseModel):
    questions: List[QuestionInput] = Field(..., min_length=1)
    subject: str = "Auto-detect"
    filename: Optional[str] = None


@app.get("/api/health")
def health_check():
    """Return backend health status without exposing secrets."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_configured = bool(api_key and api_key != "your_gemini_api_key_here")
    return {
        "status": "ok",
        "service": "PracticalAI",
        "gemini_configured": gemini_configured,
    }


@app.post("/api/upload")
async def upload_assignment(
    file: UploadFile = File(...),
    subject: str = Form("Auto-detect"),
):
    """Accept an assignment file in memory, extract text, and return identified questions."""
    try:
        content = await file.read()
        result = process_document(file.filename or "", content)
        result["subject"] = subject
        return result
    except DocumentProcessingError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error while processing document: {exc}",
        ) from exc
    finally:
        await file.close()


@app.post("/api/upload-text")
def upload_text_questions(payload: TextUploadRequest):
    """Extract and number questions from directly pasted/typed text."""
    cleaned = payload.text.strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Please enter at least one question.")

    questions = identify_questions(cleaned)
    return {
        "filename": (payload.title or "Pasted Assignment").strip() or "Pasted Assignment",
        "file_type": "text",
        "extraction_method": "Direct Text Input",
        "raw_text": cleaned,
        "question_count": len(questions),
        "questions": questions,
        "subject": payload.subject,
    }


@app.post("/api/solve")
def solve_assignment(payload: SolveRequest):
    """Generate structured AI solutions for the selected questions."""
    try:
        question_dicts = [q.model_dump() for q in payload.questions]
        solutions = solve_questions(questions=question_dicts, subject=payload.subject)
        return {
            "filename": payload.filename,
            "subject": payload.subject,
            "question_count": len(solutions),
            "solutions": solutions,
        }
    except AISolverError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected error while generating solutions: {exc}",
        ) from exc
