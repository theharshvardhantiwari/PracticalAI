import json
import os
import random
import time
from typing import List, Optional

from google import genai
from google.genai import types
from pydantic import BaseModel, Field


class AISolverError(Exception):
    """Raised when the Gemini AI solver is misconfigured or fails to generate a response."""


class SolvedQuestion(BaseModel):
    question_number: int
    original_question: str
    question_type: str = Field(
        description="Category such as 'Python Programming', 'Machine Learning', 'SQL / DBMS', 'Orange Data Mining', 'Statistics / Calculation', 'OpenCV / Computer Vision', or 'Theory'."
    )
    explanation: str = Field(
        description="Clear, student-friendly explanation of what the question asks and the approach."
    )
    solution_steps: List[str] = Field(
        default_factory=list,
        description="Ordered step-by-step solution, calculation, or workflow steps.",
    )
    code: Optional[str] = Field(
        default=None,
        description="Complete, runnable source code or SQL query when applicable; null if not applicable.",
    )
    expected_output: Optional[str] = Field(
        default=None,
        description="Description of expected output or qualitative result format; null if not applicable. Never fabricate numerical accuracy or unexecuted experimental metrics.",
    )
    required_libraries: List[str] = Field(
        default_factory=list,
        description="Required Python packages, tools, or Orange widgets; empty list if none.",
    )
    important_concepts: List[str] = Field(
        default_factory=list,
        description="Key theoretical or practical concepts tested by this question.",
    )
    practical_instructions: List[str] = Field(
        default_factory=list,
        description="Practical lab execution instructions (e.g., pip install, dataset placement, or Orange widget wiring).",
    )
    assumptions: List[str] = Field(
        default_factory=list,
        description="Explicitly list any missing datasets, unsupplied input images, or assumptions made. Empty list if none.",
    )


_SYSTEM_INSTRUCTION = """You are PracticalAI, an expert B.Tech & Computer Science practical assignment solver.

Your job is to analyze each practical lab question and return a structured, accurate JSON solution.

Strict rules:
1. Identify the subject and question_type (e.g., Programming, Machine Learning, Data Analytics, NumPy/Pandas, Computer Vision/OpenCV, SQL/DBMS, Statistics, Orange Data Mining, or Theory).
2. Determine whether the question requires programming code, mathematical calculations, theory, or software workflow instructions.
3. For programming questions: provide complete, clean, well-commented code, required_libraries, practical_instructions (how to run it), and expected_output.
4. For Machine Learning questions: cover dataset requirements, algorithm explanation, implementation steps, evaluation methodology, and how to interpret results.
5. For Orange Data Mining questions: set code to null unless Python Script widget is explicitly requested, and provide required widgets (in required_libraries), workflow connections, widget configuration steps (in solution_steps and practical_instructions), and expected results.
6. NEVER claim that you executed the code.
7. NEVER fabricate numerical results, model accuracy scores, p-values, or experimental outputs. If output depends on runtime data, describe the expected output structure/format qualitatively.
8. If the question requires an external dataset (e.g., CSV file), database table, or input image that was not supplied, explicitly state that requirement in `assumptions`.
9. Use null for `code` or `expected_output` when they do not apply, and empty lists `[]` for list fields that do not apply.
10. Keep `original_question` verbatim as provided.
"""


def _get_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        raise AISolverError(
            "GEMINI_API_KEY is not configured. Set a valid GEMINI_API_KEY in backend/.env."
        )
    return genai.Client(api_key=api_key)


def _is_transient_error(exc: Exception) -> bool:
    msg = str(exc).upper()
    return any(code in msg for code in ("503", "UNAVAILABLE", "429", "RESOURCE_EXHAUSTED", "500", "INTERNAL"))


def solve_single_question(
    client: genai.Client,
    model_name: str,
    question_number: int,
    question_text: str,
    subject: str,
) -> SolvedQuestion:
    """Solve a single practical assignment question using Gemini structured JSON output."""
    prompt = (
        f"Subject context: {subject}\n"
        f"Question number: {question_number}\n"
        f"Original question:\n{question_text}\n"
    )

    max_attempts = 4
    response = None
    for attempt in range(1, max_attempts + 1):
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=_SYSTEM_INSTRUCTION,
                    response_mime_type="application/json",
                    response_schema=SolvedQuestion,
                    temperature=0.2,
                ),
            )
            break
        except Exception as exc:
            if attempt < max_attempts and _is_transient_error(exc):
                delay = (2 ** attempt) + random.uniform(0.2, 1.0)
                time.sleep(delay)
                continue
            raise AISolverError(
                f"Gemini API request failed for Question {question_number}: {exc}"
            ) from exc

    raw_text = (response.text or "").strip()
    if not raw_text:
        raise AISolverError(f"Gemini API returned an empty response for Question {question_number}.")

    try:
        parsed = json.loads(raw_text)
        # Ensure original_question and question_number match the caller's exact values
        parsed["question_number"] = question_number
        parsed["original_question"] = question_text
        return SolvedQuestion(**parsed)
    except Exception as exc:
        raise AISolverError(
            f"Failed to parse structured AI response for Question {question_number}: {exc}"
        ) from exc


def solve_questions(
    questions: List[dict],
    subject: str = "Auto-detect",
) -> List[dict]:
    """Solve a list of extracted questions and return consistent structured dictionaries."""
    if not questions:
        raise AISolverError("No questions were provided to solve.")

    client = _get_client()
    model_name = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"

    results: List[dict] = []
    for idx, q in enumerate(questions, start=1):
        q_num = int(q.get("question_number") or idx)
        q_text = str(q.get("text") or "").strip()
        if not q_text:
            continue
        solved = solve_single_question(
            client=client,
            model_name=model_name,
            question_number=q_num,
            question_text=q_text,
            subject=subject,
        )
        results.append(solved.model_dump())

    if not results:
        raise AISolverError("No non-empty questions were provided to solve.")

    return results
