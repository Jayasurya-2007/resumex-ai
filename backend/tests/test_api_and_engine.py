"""Comprehensive automated test suite covering all RESUMEX AI requirements."""

import io
import os
import tempfile

# Use an isolated temporary SQLite database for tests
_test_db_fd, _test_db_path = tempfile.mkstemp(prefix="resumex_test_", suffix=".db")
os.close(_test_db_fd)
os.environ["DATABASE_URL"] = f"sqlite:///{_test_db_path}"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-at-least-32-characters-long"
os.environ["AI_PROVIDER"] = "none"

import pymupdf as fitz  # PyMuPDF
import pytest
from docx import Document
from fastapi.testclient import TestClient

from app.database import init_db
from app.main import app

init_db()
client = TestClient(app)

SAMPLE_RESUME_TEXT = """
Alex Rivera
alex.rivera@example.com | +1 555-234-5678 | San Francisco, CA
linkedin.com/in/alexrivera | github.com/alexrivera

Professional Summary
Full-stack software engineer with 4 years of experience building scalable web applications using Python, React, FastAPI, and PostgreSQL. Focused on clean architecture, API reliability, and measurable performance improvements.

Technical Skills
Languages: Python, TypeScript, JavaScript, SQL
Frontend: React, Tailwind CSS, Vite, HTML, CSS
Backend: FastAPI, Node.js, REST API, JWT, SQLAlchemy
Databases & DevOps: PostgreSQL, Redis, Docker, Git, GitHub Actions, AWS

Work Experience
Software Engineer | Acme Cloud Systems | Jan 2022 - Present
- Built and deployed FastAPI microservices serving 50,000+ monthly active users with 99.9% uptime.
- Optimized PostgreSQL indexing and Redis caching, reducing average API response time by 42%.
- Collaborated with frontend engineers to deliver React dashboards for real-time analytics.
- Responsible for maintaining CI/CD pipelines and automated unit testing.

Projects
TaskFlow Analytics | https://github.com/alexrivera/taskflow
- Developed a full-stack task tracker using React, FastAPI, and PostgreSQL with 25% faster query execution.
- Integrated JWT authentication and interactive charts for sprint metrics.

Education
B.S. in Computer Science, State University, 2021

Certifications
AWS Certified Cloud Practitioner, 2023
""".strip()

SAMPLE_JD = """
We are seeking a Senior Full Stack Engineer experienced with Python, FastAPI, React, TypeScript,
PostgreSQL, Docker, Kubernetes, Terraform, GraphQL, and CI/CD pipelines.
Responsibilities include designing REST APIs, optimizing database queries, building responsive UIs,
and implementing automated testing and observability with Prometheus and Grafana.
""".strip()


def _make_pdf_bytes(text: str) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((50, 60), text, fontsize=10)
    data = doc.tobytes()
    doc.close()
    return data


def _make_scanned_pdf_bytes() -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    # Insert a small blank white RGB image (no selectable text)
    import PIL.Image

    img = PIL.Image.new("RGB", (200, 200), color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    page.insert_image(fitz.Rect(50, 50, 250, 250), stream=buf.getvalue())
    data = doc.tobytes()
    doc.close()
    return data


def _make_docx_bytes(text: str, include_table: bool = False) -> bytes:
    doc = Document()
    for line in text.splitlines():
        if line.strip():
            doc.add_paragraph(line.strip())
    if include_table:
        tbl = doc.add_table(rows=2, cols=2)
        tbl.cell(0, 0).text = "Skill"
        tbl.cell(0, 1).text = "Tool"
        tbl.cell(1, 0).text = "Backend"
        tbl.cell(1, 1).text = "FastAPI"
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def test_health_endpoint():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["database"] == "ok"
    assert body["ai_configured"] is False


def test_upload_valid_pdf():
    pdf_bytes = _make_pdf_bytes(SAMPLE_RESUME_TEXT)
    resp = client.post(
        "/api/resume/upload",
        files={"file": ("alex_resume.pdf", pdf_bytes, "application/pdf")},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["file_type"] == "PDF"
    assert data["word_count"] > 100
    assert "Alex Rivera" in data["extracted_text"]
    assert "deleted" in data["processing_note"].lower()


def test_upload_valid_docx_with_table_warning():
    docx_bytes = _make_docx_bytes(SAMPLE_RESUME_TEXT, include_table=True)
    resp = client.post(
        "/api/resume/upload",
        files={
            "file": (
                "alex_resume.docx",
                docx_bytes,
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["file_type"] == "DOCX"
    assert data["layout_signals"]["possible_tables"] == 1
    assert any("table" in w.lower() for w in data["warnings"])


def test_upload_valid_txt():
    resp = client.post(
        "/api/resume/upload",
        files={"file": ("resume.txt", SAMPLE_RESUME_TEXT.encode("utf-8"), "text/plain")},
    )
    assert resp.status_code == 200
    assert resp.json()["file_type"] == "TXT"


def test_invalid_file_upload_rejected():
    # Wrong extension
    resp = client.post(
        "/api/resume/upload",
        files={"file": ("malware.exe", b"MZ\x90\x00", "application/octet-stream")},
    )
    assert resp.status_code == 400

    # Spoofed PDF extension with non-PDF bytes
    resp2 = client.post(
        "/api/resume/upload",
        files={"file": ("fake.pdf", b"NOT_A_REAL_PDF_FILE", "application/pdf")},
    )
    assert resp2.status_code == 400


def test_unreadable_scanned_pdf_handled_gracefully():
    scanned = _make_scanned_pdf_bytes()
    resp = client.post(
        "/api/resume/upload",
        files={"file": ("scanned.pdf", scanned, "application/pdf")},
    )
    assert resp.status_code == 422
    assert "readable text" in resp.json()["detail"].lower()


def test_guest_analysis_without_and_with_jd():
    # Without JD
    r1 = client.post(
        "/api/resume/analyze",
        json={"resume_text": SAMPLE_RESUME_TEXT, "filename": "Alex.pdf"},
    )
    assert r1.status_code == 200
    d1 = r1.json()
    assert d1["is_guest_preview"] is True
    assert d1["saved"] is False
    assert d1["has_job_description"] is False
    assert 0 <= d1["overall_score"] <= 100
    assert len(d1["recommendations"]) <= 3
    omitted = [b for b in d1["scoring_method"]["breakdown"] if b["omitted"]]
    assert len(omitted) == 1
    assert omitted[0]["key"] == "jd_keyword_matching"
    assert sum(b["max_points"] for b in d1["scoring_method"]["breakdown"]) == 100

    # With JD
    r2 = client.post(
        "/api/resume/analyze",
        json={
            "resume_text": SAMPLE_RESUME_TEXT,
            "filename": "Alex.pdf",
            "target_role": "Senior Full Stack Engineer",
            "job_description": SAMPLE_JD,
        },
    )
    assert r2.status_code == 200
    d2 = r2.json()
    assert d2["has_job_description"] is True
    assert d2["job_match"]["similarity_score"] is not None
    missing = set(d2["keyword_results"]["missing_keywords"])
    assert "kubernetes" in missing or "terraform" in missing or "graphql" in missing
    matching = set(d2["keyword_results"]["matching_keywords"])
    assert "python" in matching and "react" in matching


def test_deterministic_scoring_not_random():
    r1 = client.post("/api/resume/analyze", json={"resume_text": SAMPLE_RESUME_TEXT, "job_description": SAMPLE_JD})
    r2 = client.post("/api/resume/analyze", json={"resume_text": SAMPLE_RESUME_TEXT, "job_description": SAMPLE_JD})
    assert r1.json()["overall_score"] == r2.json()["overall_score"]


def test_auth_history_pdf_improve_delete_lifecycle():
    # Register
    reg = client.post(
        "/api/auth/register",
        json={"name": "Alex Tester", "email": "alex@test.dev", "password": "Password123"},
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Duplicate email conflict
    dup = client.post(
        "/api/auth/register",
        json={"name": "Alex Dup", "email": "alex@test.dev", "password": "Password123"},
    )
    assert dup.status_code == 409

    # Login
    login = client.post(
        "/api/auth/login",
        json={"email": "alex@test.dev", "password": "Password123"},
    )
    assert login.status_code == 200

    # /me
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "alex@test.dev"

    # Save analysis
    ana = client.post(
        "/api/resume/analyze",
        headers=headers,
        json={
            "resume_text": SAMPLE_RESUME_TEXT,
            "filename": "Alex_Rivera_Resume.pdf",
            "target_role": "Full Stack Engineer",
            "job_description": SAMPLE_JD,
            "save_to_history": True,
        },
    )
    assert ana.status_code == 200
    body = ana.json()
    assert body["saved"] is True
    assert body["is_guest_preview"] is False
    analysis_id = body["id"]

    # History
    hist = client.get("/api/resume/history", headers=headers)
    assert hist.status_code == 200
    assert any(h["id"] == analysis_id for h in hist.json())

    # Get by ID
    detail = client.get(f"/api/resume/{analysis_id}", headers=headers)
    assert detail.status_code == 200
    assert detail.json()["id"] == analysis_id

    # PDF Report Download
    pdf_resp = client.get(f"/api/resume/{analysis_id}/report", headers=headers)
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF-")
    assert len(pdf_resp.content) > 1500

    # AI Improve (fallback mode when AI_PROVIDER=none)
    imp = client.post(
        "/api/resume/improve",
        headers=headers,
        json={
            "section_type": "experience",
            "content": "Responsible for maintaining backend APIs. Worked on building dashboards.",
            "target_role": "Backend Engineer",
        },
    )
    assert imp.status_code == 200
    imp_body = imp.json()
    assert imp_body["mode"] == "rule_based_fallback"
    assert imp_body["ai_configured"] is False
    improved_lower = imp_body["improved_content"].lower()
    assert "responsible for" not in improved_lower
    assert "maintained backend apis" in improved_lower
    assert "built dashboards" in improved_lower

    # Verify percentage & scale metrics are detected properly (no broken %\b regex)
    assert body["detected_metadata"]["quantified_metrics_count"] >= 3

    # Cross-user access isolation
    reg2 = client.post(
        "/api/auth/register",
        json={"name": "Other User", "email": "other@test.dev", "password": "Password123"},
    )
    other_headers = {"Authorization": f"Bearer {reg2.json()['access_token']}"}
    assert client.get(f"/api/resume/{analysis_id}", headers=other_headers).status_code == 404
    assert client.delete(f"/api/resume/{analysis_id}", headers=other_headers).status_code == 404

    # Delete analysis
    deleted = client.delete(f"/api/resume/{analysis_id}", headers=headers)
    assert deleted.status_code == 200
    assert client.get(f"/api/resume/{analysis_id}", headers=headers).status_code == 404


def teardown_module(_module):
    if os.path.exists(_test_db_path):
        try:
            os.unlink(_test_db_path)
        except OSError:
            pass
