"""Secure resume parsing service with temporary file handling and OCR fallback."""

from __future__ import annotations

import logging
import os
import re
import shutil
import tempfile
from pathlib import Path
from typing import Any, Dict, List, Tuple

import pymupdf as fitz  # PyMuPDF
from docx import Document
from fastapi import HTTPException, UploadFile, status
from PIL import Image

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# Basic magic byte signatures for content-type validation beyond filename extensions
PDF_MAGIC = b"%PDF-"
ZIP_MAGIC = b"PK\x03\x04"  # DOCX is an OOXML ZIP container

CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def _sanitize_filename(name: str) -> str:
    base = Path(name or "resume").name
    cleaned = re.sub(r"[^a-zA-Z0-9._\- ]+", "_", base).strip()
    return cleaned[:200] or "resume"


def _clean_text(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = CONTROL_CHARS_RE.sub("", text)
    # Collapse excessive blank lines while preserving section breaks
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _detect_tesseract() -> str | None:
    if settings.tesseract_cmd and Path(settings.tesseract_cmd).exists():
        return settings.tesseract_cmd
    return shutil.which("tesseract")


def _try_ocr_pdf_page(page: fitz.Page) -> Tuple[str, str | None]:
    """Attempt OCR on a single PDF page image if Tesseract is installed."""
    tesseract_path = _detect_tesseract()
    if not tesseract_path:
        return "", (
            "Scanned/image-based PDF detected, but Tesseract OCR is not installed on this server. "
            "Upload a text-based PDF, DOCX, or paste your resume text manually."
        )
    try:
        import pytesseract

        pytesseract.pytesseract.tesseract_cmd = tesseract_path
        pix = page.get_pixmap(dpi=220)
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        text = pytesseract.image_to_string(img)
        return text or "", None
    except Exception as exc:
        logger.warning("OCR extraction failed on page %s: %s", page.number, exc)
        return "", "OCR failed while reading a scanned page. Please try a text-based PDF or DOCX."


def _analyze_pdf_layout(doc: fitz.Document) -> Dict[str, Any]:
    """Inspect measurable PDF layout attributes that commonly impact ATS parsers."""
    page_count = len(doc)
    total_images = 0
    possible_multi_column = False
    possible_tables = 0
    has_text_boxes = 0
    fonts_used = set()
    non_standard_chars = 0
    header_footer_risk = False
    encrypted = doc.is_encrypted

    for page in doc:
        images = page.get_images(full=True)
        total_images += len(images)

        blocks = page.get_text("blocks") or []
        text_blocks = [b for b in blocks if len(b) >= 7 and b[6] == 0 and str(b[4]).strip()]
        has_text_boxes += len(text_blocks)

        page_width = page.rect.width or 612.0
        page_height = page.rect.height or 792.0

        # Detect multi-column layouts by checking side-by-side non-overlapping text blocks
        left_blocks = []
        right_blocks = []
        for b in text_blocks:
            x0, y0, x1, y1, txt = b[0], b[1], b[2], b[3], str(b[4]).strip()
            width = x1 - x0
            if width < page_width * 0.58:
                if x1 < page_width * 0.55:
                    left_blocks.append((y0, y1))
                elif x0 > page_width * 0.42:
                    right_blocks.append((y0, y1))
            # Check text placed in extreme header/footer margin zones (risky for some ATS parsers)
            if y1 < page_height * 0.06 or y0 > page_height * 0.94:
                if re.search(r"[@\d]{3,}", txt):
                    header_footer_risk = True

        vertical_overlaps = 0
        for ly0, ly1 in left_blocks:
            for ry0, ry1 in right_blocks:
                if min(ly1, ry1) - max(ly0, ry0) > 8:
                    vertical_overlaps += 1
        if vertical_overlaps >= 3:
            possible_multi_column = True

        # Detect tables via PyMuPDF table finder when available
        try:
            tables = page.find_tables()
            if tables and getattr(tables, "tables", None):
                possible_tables += len(tables.tables)
        except Exception:
            pass

        # Gather fonts used
        try:
            for f in page.get_fonts(full=True):
                if len(f) > 3 and f[3]:
                    fonts_used.add(re.sub(r"^[A-Z]{6}\+", "", str(f[3])))
        except Exception:
            pass

        # Check unusual glyph characters / icons commonly used in graphic resumes
        page_text = page.get_text("text") or ""
        non_standard_chars += len(re.findall(r"[\u25a0-\u25ff\u2600-\u27bf\uf000-\uf8ff]", page_text))

    return {
        "source_type": "pdf",
        "page_count": page_count,
        "image_count": total_images,
        "possible_multi_column": possible_multi_column,
        "possible_tables": possible_tables,
        "text_block_count": has_text_boxes,
        "fonts": sorted(list(fonts_used))[:12],
        "icon_or_private_use_chars": non_standard_chars,
        "header_footer_contact_risk": header_footer_risk,
        "is_encrypted": encrypted,
    }


def _extract_pdf(file_path: str) -> Tuple[str, int, bool, Dict[str, Any], List[str]]:
    warnings: List[str] = []
    used_ocr = False
    try:
        doc = fitz.open(file_path)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not open PDF file. It may be corrupted or not a valid PDF.",
        )

    try:
        if doc.is_encrypted:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This PDF is password-protected. Please upload an unlocked version.",
            )

        page_count = len(doc)
        if page_count == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The uploaded PDF contains no pages.",
            )
        if page_count > 20:
            warnings.append(
                f"PDF has {page_count} pages. Only the first 10 pages were processed for performance."
            )

        layout_signals = _analyze_pdf_layout(doc)
        pages_text: List[str] = []
        ocr_warning_added = False

        for idx in range(min(page_count, 10)):
            page = doc[idx]
            txt = (page.get_text("text") or "").strip()
            if len(txt) < 40 and page.get_images(full=True):
                ocr_txt, ocr_warn = _try_ocr_pdf_page(page)
                if ocr_txt.strip():
                    txt = ocr_txt.strip()
                    used_ocr = True
                elif ocr_warn and not ocr_warning_added:
                    warnings.append(ocr_warn)
                    ocr_warning_added = True
            pages_text.append(txt)

        combined = _clean_text("\n\n".join(p for p in pages_text if p))
        if used_ocr:
            warnings.append(
                "Text was partially extracted using OCR. Verify spelling and formatting in the preview."
            )
        layout_signals["used_ocr"] = used_ocr
        return combined, page_count, used_ocr, layout_signals, warnings
    finally:
        doc.close()


def _extract_docx(file_path: str) -> Tuple[str, int, bool, Dict[str, Any], List[str]]:
    warnings: List[str] = []
    try:
        doc = Document(file_path)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not read DOCX file. Make sure it is a valid Microsoft Word (.docx) document.",
        )

    parts: List[str] = []
    header_footer_text = False
    image_count = 0

    # Check headers/footers (some ATS systems skip text placed inside Word headers/footers)
    for section in doc.sections:
        for container in (section.header, section.footer):
            if container:
                htxt = " ".join(p.text.strip() for p in container.paragraphs if p.text.strip())
                if htxt:
                    header_footer_text = True
                    parts.append(htxt)

    # Paragraphs
    for para in doc.paragraphs:
        if para.text.strip():
            parts.append(para.text.strip())

    # Tables
    table_count = len(doc.tables)
    for table in doc.tables:
        for row in table.rows:
            row_cells = [cell.text.strip().replace("\n", " | ") for cell in row.cells if cell.text.strip()]
            if row_cells:
                # Avoid repeating merged cell text
                deduped = []
                for rc in row_cells:
                    if not deduped or deduped[-1] != rc:
                        deduped.append(rc)
                parts.append(" | ".join(deduped))

    # Count embedded images safely
    try:
        for rel in doc.part.rels.values():
            if "image" in str(rel.reltype).lower():
                image_count += 1
    except Exception:
        pass

    combined = _clean_text("\n".join(parts))
    est_pages = max(1, round(len(combined.split()) / 480)) if combined else 1

    if table_count > 0:
        warnings.append(
            f"Detected {table_count} table(s) in your DOCX file. Complex tables can confuse older ATS parsers."
        )
    if header_footer_text:
        warnings.append(
            "Text detected in document header/footer. Keep contact details in the main document body for reliable ATS parsing."
        )

    layout_signals = {
        "source_type": "docx",
        "page_count": est_pages,
        "image_count": image_count,
        "possible_multi_column": table_count >= 2,
        "possible_tables": table_count,
        "text_block_count": len(doc.paragraphs),
        "fonts": [],
        "icon_or_private_use_chars": len(re.findall(r"[\u25a0-\u25ff\u2600-\u27bf\uf000-\uf8ff]", combined)),
        "header_footer_contact_risk": header_footer_text,
        "is_encrypted": False,
        "used_ocr": False,
    }
    return combined, est_pages, False, layout_signals, warnings


def _extract_txt(raw_bytes: bytes) -> Tuple[str, int, bool, Dict[str, Any], List[str]]:
    warnings: List[str] = []
    # Try UTF-8 then latin-1 fallback
    try:
        decoded = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        try:
            decoded = raw_bytes.decode("cp1252")
            warnings.append("File decoded using Windows-1252 encoding. Saving as UTF-8 is recommended.")
        except UnicodeDecodeError:
            decoded = raw_bytes.decode("latin-1", errors="replace")
            warnings.append("File contained non-UTF-8 characters that were replaced during reading.")

    combined = _clean_text(decoded)
    est_pages = max(1, round(len(combined.split()) / 480)) if combined else 1
    layout_signals = {
        "source_type": "txt",
        "page_count": est_pages,
        "image_count": 0,
        "possible_multi_column": False,
        "possible_tables": 0,
        "text_block_count": len([p for p in combined.split("\n\n") if p.strip()]),
        "fonts": [],
        "icon_or_private_use_chars": 0,
        "header_footer_contact_risk": False,
        "is_encrypted": False,
        "used_ocr": False,
    }
    return combined, est_pages, False, layout_signals, warnings


async def parse_uploaded_resume(upload: UploadFile) -> Dict[str, Any]:
    """Validate, temporarily store, extract text & layout signals, and delete temp file immediately."""
    original_name = _sanitize_filename(upload.filename or "resume")
    ext = Path(original_name).suffix.lower()

    if ext not in settings.allowed_extension_list:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format '{ext or 'unknown'}'. Allowed formats: PDF, DOCX, TXT.",
        )

    # Read bounded bytes to prevent oversized memory spikes
    raw_bytes = await upload.read(settings.max_upload_size_bytes + 1)
    if len(raw_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded file is empty.",
        )
    if len(raw_bytes) > settings.max_upload_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the {settings.max_upload_size_mb} MB size limit.",
        )

    # Validate magic bytes to protect against renamed malicious files
    if ext == ".pdf" and not raw_bytes.startswith(PDF_MAGIC):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match a valid PDF document.",
        )
    if ext == ".docx" and not raw_bytes.startswith(ZIP_MAGIC):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match a valid DOCX document.",
        )
    if ext == ".txt" and b"\x00" in raw_bytes[:1024]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File appears to be binary rather than plain text.",
        )

    temp_path: str | None = None
    try:
        if ext in (".pdf", ".docx"):
            fd, temp_path = tempfile.mkstemp(prefix="resumex_", suffix=ext)
            try:
                with os.fdopen(fd, "wb") as tmp_file:
                    tmp_file.write(raw_bytes)
            except Exception:
                if os.path.exists(temp_path):
                    os.unlink(temp_path)
                raise

            if ext == ".pdf":
                text, page_count, used_ocr, layout_signals, warnings = _extract_pdf(temp_path)
            else:
                text, page_count, used_ocr, layout_signals, warnings = _extract_docx(temp_path)
        else:
            text, page_count, used_ocr, layout_signals, warnings = _extract_txt(raw_bytes)
    finally:
        # Always delete temporary file immediately after parsing
        if temp_path and os.path.exists(temp_path):
            try:
                os.unlink(temp_path)
            except OSError as exc:
                logger.warning("Failed to remove temp file %s: %s", temp_path, exc)

    if len(text.strip()) < 20:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "We could not extract enough readable text from this file. "
                "If it is a scanned image PDF or graphic resume, upload a text-based PDF/DOCX "
                "or paste your resume text manually."
            ),
        )

    words = text.split()
    return {
        "filename": original_name,
        "file_type": ext.lstrip(".").upper(),
        "file_size_bytes": len(raw_bytes),
        "page_count": page_count,
        "word_count": len(words),
        "char_count": len(text),
        "used_ocr": used_ocr,
        "extracted_text": text,
        "layout_signals": layout_signals,
        "warnings": warnings,
        "processing_note": (
            "Uploaded file was validated, processed in temporary storage, "
            "and permanently deleted immediately after text extraction."
        ),
    }
