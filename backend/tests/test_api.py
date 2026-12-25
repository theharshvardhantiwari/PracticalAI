import io
import sys
from pathlib import Path

import fitz
from docx import Document
from fastapi.testclient import TestClient

# Ensure backend root is importable
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from main import app  # noqa: E402

client = TestClient(app)


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["service"] == "PracticalAI"
    assert "gemini_configured" in data


def test_upload_pdf():
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text(
        (72, 72),
        "Q1. Write a Python program to implement binary search on a sorted list.\n"
        "Q2. Explain time complexity of binary search.",
    )
    pdf_bytes = doc.tobytes()
    doc.close()

    res = client.post(
        "/api/upload",
        files={"file": ("lab1.pdf", pdf_bytes, "application/pdf")},
        data={"subject": "Python Programming"},
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["filename"] == "lab1.pdf"
    assert data["question_count"] == 2
    assert "binary search" in data["questions"][0]["text"].lower()


def test_upload_docx():
    doc = Document()
    doc.add_paragraph("1. Create a Pandas DataFrame from a dictionary and display summary statistics.")
    doc.add_paragraph("2. Handle missing values using fillna() and dropna().")
    buf = io.BytesIO()
    doc.save(buf)

    res = client.post(
        "/api/upload",
        files={
            "file": (
                "pandas_lab.docx",
                buf.getvalue(),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
        data={"subject": "NumPy & Pandas"},
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["question_count"] == 2
    assert "Pandas DataFrame" in data["questions"][0]["text"]


def test_upload_invalid_extension():
    res = client.post(
        "/api/upload",
        files={"file": ("notes.txt", b"hello world", "text/plain")},
    )
    assert res.status_code == 400


def test_upload_text():
    res = client.post(
        "/api/upload-text",
        json={
            "text": "Q1. Write a SQL query to find the second highest salary.\nQ2. Explain 3NF normalization.",
            "subject": "SQL & DBMS",
            "title": "DBMS Lab 2",
        },
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["filename"] == "DBMS Lab 2"
    assert data["question_count"] == 2
    assert "second highest salary" in data["questions"][0]["text"].lower()


def test_solve_without_api_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    res = client.post(
        "/api/solve",
        json={
            "questions": [{"question_number": 1, "text": "Write a Python hello world."}],
            "subject": "Python Programming",
            "filename": "test.pdf",
        },
    )
    assert res.status_code == 503
    assert "GEMINI_API_KEY" in res.json()["detail"]


if __name__ == "__main__":
    test_health()
    test_upload_pdf()
    test_upload_docx()
    test_upload_invalid_extension()
    test_upload_text()

    # Run solve test without monkeypatch by checking current env
    import os
    orig = os.environ.pop("GEMINI_API_KEY", None)
    try:
        res = client.post(
            "/api/solve",
            json={
                "questions": [{"question_number": 1, "text": "Write a Python hello world."}],
                "subject": "Python Programming",
                "filename": "test.pdf",
            },
        )
        assert res.status_code == 503
    finally:
        if orig is not None:
            os.environ["GEMINI_API_KEY"] = orig

    print("ALL BACKEND TESTS PASSED")
