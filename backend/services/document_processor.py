import io
import os
import random
import re
import time
from pathlib import Path
from typing import Dict, List, Tuple

import fitz  # PyMuPDF
import pytesseract
from docx import Document
from PIL import Image, UnidentifiedImageError

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".jpg", ".jpeg", ".png"}
MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024  # 15 MB

def _configure_tesseract() -> None:
    """Configure pytesseract executable path from env or common Windows install locations."""
    env_cmd = os.getenv("TESSERACT_CMD", "").strip()
    if env_cmd:
        pytesseract.pytesseract.tesseract_cmd = env_cmd
        return

    common_paths = [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Programs\Tesseract-OCR\tesseract.exe"),
    ]
    for candidate in common_paths:
        if os.path.isfile(candidate):
            pytesseract.pytesseract.tesseract_cmd = candidate
            return


class DocumentProcessingError(Exception):
    """Raised when an uploaded document is invalid, unreadable, or empty."""


def validate_file(filename: str, content: bytes) -> str:
    """Validate filename extension and file size; return normalized extension."""
    if not filename:
        raise DocumentProcessingError("Uploaded file is missing a filename.")

    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise DocumentProcessingError(
            f"Unsupported file type '{ext}'. Allowed formats: PDF, DOCX, JPG, PNG."
        )

    if not content:
        raise DocumentProcessingError("Uploaded file is empty.")

    if len(content) > MAX_FILE_SIZE_BYTES:
        raise DocumentProcessingError(
            "File exceeds the 15 MB size limit. Please upload a smaller file."
        )

    return ext


def _ocr_image(image: Image.Image) -> str:
    """Run Tesseract OCR on a PIL Image, falling back to Gemini Vision if Tesseract is unavailable."""
    _configure_tesseract()
    try:
        if image.mode not in ("RGB", "L"):
            image = image.convert("RGB")
        return pytesseract.image_to_string(image).strip()
    except pytesseract.TesseractNotFoundError as exc:
        # Fallback to Gemini Vision OCR if GEMINI_API_KEY is configured
        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        if api_key and api_key != "your_gemini_api_key_here":
            return _ocr_with_gemini(image)
        raise DocumentProcessingError(
            "Tesseract OCR is not installed or not in PATH on the server. "
            "Install Tesseract OCR or set TESSERACT_CMD in backend/.env to process scanned documents/images."
        ) from exc
    except Exception as exc:
        raise DocumentProcessingError(f"OCR failed on image content: {exc}") from exc


def _ocr_with_gemini(image: Image.Image) -> str:
    """Extract text from an image using Gemini Vision when Tesseract is not installed."""
    try:
        from google import genai
        from google.genai import types

        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        model_name = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
        client = genai.Client(api_key=api_key)

        buf = io.BytesIO()
        if image.mode not in ("RGB", "L"):
            image = image.convert("RGB")
        image.save(buf, format="PNG")
        img_bytes = buf.getvalue()

        max_attempts = 4
        for attempt in range(1, max_attempts + 1):
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=[
                        types.Part.from_bytes(data=img_bytes, mime_type="image/png"),
                        "Transcribe all text and practical assignment questions from this image verbatim. "
                        "Preserve question numbers and formatting. Return only the extracted text.",
                    ],
                )
                return (response.text or "").strip()
            except Exception as exc:
                msg = str(exc).upper()
                is_transient = any(
                    c in msg for c in ("503", "UNAVAILABLE", "429", "RESOURCE_EXHAUSTED", "500", "INTERNAL")
                )
                if attempt < max_attempts and is_transient:
                    time.sleep((2 ** attempt) + random.uniform(0.2, 1.0))
                    continue
                raise
    except Exception as exc:
        raise DocumentProcessingError(
            f"Tesseract OCR is not installed and Gemini Vision OCR fallback failed: {exc}"
        ) from exc


def _extract_pdf(content: bytes) -> Tuple[str, str]:
    """Extract text from PDF via PyMuPDF, falling back to OCR for scanned pages."""
    try:
        doc = fitz.open(stream=content, filetype="pdf")
    except Exception as exc:
        raise DocumentProcessingError(f"Unable to open PDF document: {exc}") from exc

    if doc.page_count == 0:
        raise DocumentProcessingError("The uploaded PDF contains no pages.")

    pages_text: List[str] = []
    used_ocr = False
    used_text = False

    try:
        for page in doc:
            text = (page.get_text("text") or "").strip()
            if len(text) >= 20:
                pages_text.append(text)
                used_text = True
            else:
                # Scanned or image-only page fallback
                pix = page.get_pixmap(dpi=200)
                img = Image.open(io.BytesIO(pix.tobytes("png")))
                ocr_text = _ocr_image(img)
                if ocr_text:
                    pages_text.append(ocr_text)
                    used_ocr = True
    finally:
        doc.close()

    combined = "\n\n".join(pages_text).strip()
    if not combined:
        raise DocumentProcessingError(
            "No readable text could be extracted from the PDF."
        )

    if used_ocr and used_text:
        method = "PyMuPDF + OCR"
    elif used_ocr:
        method = "PyMuPDF OCR"
    else:
        method = "PyMuPDF"

    return combined, method


def _extract_docx(content: bytes) -> Tuple[str, str]:
    """Extract paragraphs and table text from a DOCX file."""
    try:
        doc = Document(io.BytesIO(content))
    except Exception as exc:
        raise DocumentProcessingError(f"Unable to read DOCX file: {exc}") from exc

    blocks: List[str] = []
    for para in doc.paragraphs:
        text = para.text.strip()
        if text:
            blocks.append(text)

    for table in doc.tables:
        for row in table.rows:
            row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if row_cells:
                blocks.append(" | ".join(row_cells))

    combined = "\n".join(blocks).strip()
    if not combined:
        raise DocumentProcessingError("No readable text found in the DOCX document.")

    return combined, "python-docx"


def _extract_image(content: bytes) -> Tuple[str, str]:
    """Extract text from JPG/PNG image using Tesseract OCR."""
    try:
        image = Image.open(io.BytesIO(content))
        image.load()
    except (UnidentifiedImageError, Exception) as exc:
        raise DocumentProcessingError(f"Unable to decode image file: {exc}") from exc

    text = _ocr_image(image)
    if not text:
        raise DocumentProcessingError(
            "No readable text was detected in the image. Try a clearer, higher-resolution image."
        )

    return text, "Tesseract OCR"


# Matches common assignment question headers at the start of a line:
# e.g., "Q1.", "Q.1", "Q 1:", "Question 1:", "1.", "1)", "Practical 1:", "Experiment 1:"
_QUESTION_START_RE = re.compile(
    r"^\s*(?:"
    r"(?:Question|Ques\.?|Q\.?)\s*\d+\s*[\.\):\-]?"
    r"|(?:Practical|Experiment|Exp\.?|Assignment|Exercise|Problem)\s*\d+\s*[\.\):\-]?"
    r"|\d{1,2}\s*[\.\)]\s+"
    r")",
    re.IGNORECASE,
)


def identify_questions(raw_text: str) -> List[Dict[str, object]]:
    """Split raw document text into numbered questions while preserving original wording."""
    cleaned = re.sub(r"\r\n?", "\n", raw_text).strip()
    if not cleaned:
        return []

    lines = cleaned.split("\n")
    chunks: List[List[str]] = []
    current_chunk: List[str] = []

    for line in lines:
        stripped = line.strip()
        if not stripped:
            if current_chunk:
                current_chunk.append("")
            continue

        if _QUESTION_START_RE.match(stripped):
            if current_chunk:
                text_block = "\n".join(current_chunk).strip()
                if text_block:
                    chunks.append([text_block])
                current_chunk = []
            current_chunk.append(stripped)
        else:
            current_chunk.append(stripped)

    if current_chunk:
        text_block = "\n".join(current_chunk).strip()
        if text_block:
            chunks.append([text_block])

    # Normalize chunks into numbered question objects
    questions: List[Dict[str, object]] = []
    for idx, chunk_parts in enumerate(chunks, start=1):
        text = "\n".join(chunk_parts).strip()
        if text:
            questions.append({"question_number": idx, "text": text})

    if not questions:
        questions.append({"question_number": 1, "text": cleaned})

    return questions


def process_document(filename: str, content: bytes) -> Dict[str, object]:
    """Validate, extract text, and identify questions from an uploaded assignment file."""
    ext = validate_file(filename, content)

    if ext == ".pdf":
        raw_text, method = _extract_pdf(content)
    elif ext == ".docx":
        raw_text, method = _extract_docx(content)
    else:
        raw_text, method = _extract_image(content)

    questions = identify_questions(raw_text)
    if not questions:
        raise DocumentProcessingError("Could not identify any questions in the document.")

    return {
        "filename": filename,
        "file_type": ext.lstrip("."),
        "extraction_method": method,
        "raw_text": raw_text,
        "question_count": len(questions),
        "questions": questions,
    }
