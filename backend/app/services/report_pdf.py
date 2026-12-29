"""Professional PDF report generator using ReportLab."""

from __future__ import annotations

import io
from datetime import datetime
from typing import Any, Dict, List

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from xml.sax.saxutils import escape

# Brand colors (print-friendly adaptation of dark + royal blue identity)
ROYAL_BLUE = colors.HexColor("#4169E1")
DARK_HEADER = colors.HexColor("#0F172A")
SLATE_TEXT = colors.HexColor("#1E293B")
MUTED_TEXT = colors.HexColor("#64748B")
SURFACE_LIGHT = colors.HexColor("#F1F5F9")
BORDER_LIGHT = colors.HexColor("#CBD5E1")
SUCCESS_GREEN = colors.HexColor("#16A34A")
WARN_AMBER = colors.HexColor("#D97706")
ERROR_RED = colors.HexColor("#DC2626")


def _safe(text: Any) -> str:
    return escape(str(text or ""))


def _score_color(score: float):
    if score >= 80:
        return SUCCESS_GREEN
    if score >= 55:
        return WARN_AMBER
    return ERROR_RED


def generate_pdf_report(analysis_data: Dict[str, Any]) -> bytes:
    """Generate a clean, structured PDF ATS analysis report in memory."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title="RESUMEX AI - ATS Resume Analysis Report",
        author="RESUMEX AI",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "RxTitle",
        parent=styles["Heading1"],
        fontSize=20,
        textColor=colors.white,
        spaceAfter=4,
        fontName="Helvetica-Bold",
    )
    subtitle_style = ParagraphStyle(
        "RxSub",
        parent=styles["Normal"],
        fontSize=9.5,
        textColor=colors.HexColor("#CBD5E1"),
        fontName="Helvetica",
    )
    section_heading = ParagraphStyle(
        "RxSection",
        parent=styles["Heading2"],
        fontSize=12.5,
        textColor=DARK_HEADER,
        spaceBefore=12,
        spaceAfter=5,
        fontName="Helvetica-Bold",
    )
    body_style = ParagraphStyle(
        "RxBody",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13.5,
        textColor=SLATE_TEXT,
    )
    muted_style = ParagraphStyle(
        "RxMuted",
        parent=styles["Normal"],
        fontSize=8.5,
        leading=12,
        textColor=MUTED_TEXT,
    )

    story: List[Any] = []

    # ── Header Banner ───────────────────────────────────────────────────────────
    overall_score = float(analysis_data.get("overall_score", 0))
    grade = analysis_data.get("grade", "N/A")
    filename = analysis_data.get("filename", "Resume")
    target_role = analysis_data.get("target_role") or "Not specified"
    created_at = analysis_data.get("created_at", "")
    if isinstance(created_at, datetime):
        created_str = created_at.strftime("%Y-%m-%d %H:%M UTC")
    else:
        created_str = str(created_at)[:19].replace("T", " ")

    banner_table = Table(
        [
            [
                Paragraph("RESUMEX AI", title_style),
                Paragraph(
                    f"<font size='22'><b>{overall_score:.1f}</b></font><font size='11'>/100</font><br/>"
                    f"<font size='9'>{_safe(grade)}</font>",
                    ParagraphStyle(
                        "ScoreBox",
                        parent=styles["Normal"],
                        textColor=colors.white,
                        alignment=2,
                        leading=18,
                    ),
                ),
            ],
            [
                Paragraph(
                    f"ATS Resume Analysis Report  |  Smarter Resumes. Better Careers.",
                    subtitle_style,
                ),
                Paragraph(f"Generated: {_safe(created_str)}", ParagraphStyle("GenDt", parent=subtitle_style, alignment=2)),
            ],
        ],
        colWidths=[125 * mm, 53 * mm],
    )
    banner_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), DARK_HEADER),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 14),
                ("RIGHTPADDING", (0, 0), (-1, -1), 14),
                ("TOPPADDING", (0, 0), (-1, 0), 14),
                ("BOTTOMPADDING", (0, 0), (-1, 0), 4),
                ("TOPPADDING", (0, 1), (-1, 1), 2),
                ("BOTTOMPADDING", (0, 1), (-1, 1), 12),
                ("LINEBELOW", (0, -1), (-1, -1), 3, ROYAL_BLUE),
            ]
        )
    )
    story.append(banner_table)
    story.append(Spacer(1, 10))

    # ── Meta Summary Row ────────────────────────────────────────────────────────
    job_match = analysis_data.get("job_match") or {}
    match_str = (
        f"{job_match['similarity_score']:.1f}%"
        if job_match.get("has_job_description") and job_match.get("similarity_score") is not None
        else "No JD provided"
    )
    meta_table = Table(
        [
            [
                Paragraph(f"<b>Document:</b> {_safe(filename)}", body_style),
                Paragraph(f"<b>Target Role:</b> {_safe(target_role)}", body_style),
                Paragraph(f"<b>Job Match:</b> {_safe(match_str)}", body_style),
            ]
        ],
        colWidths=[70 * mm, 62 * mm, 46 * mm],
    )
    meta_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), SURFACE_LIGHT),
                ("BOX", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, BORDER_LIGHT),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(meta_table)
    story.append(Spacer(1, 8))

    explanation = analysis_data.get("score_explanation") or ""
    if explanation:
        story.append(Paragraph(_safe(explanation), body_style))
        story.append(Spacer(1, 4))

    # ── Weighted Scoring Breakdown ──────────────────────────────────────────────
    scoring_method = analysis_data.get("scoring_method") or {}
    breakdown = scoring_method.get("breakdown") or []
    if breakdown:
        story.append(Paragraph("Weighted Scoring Breakdown", section_heading))
        if scoring_method.get("note"):
            story.append(Paragraph(_safe(scoring_method["note"]), muted_style))
            story.append(Spacer(1, 4))

        rows = [["Category", "Earned", "Max", "Score %"]]
        for b in breakdown:
            pct = "Omitted" if b.get("omitted") else f"{b.get('percentage', 0):.1f}%"
            rows.append(
                [
                    _safe(b.get("label")),
                    f"{b.get('earned_points', 0):.1f}",
                    str(b.get("max_points", 0)),
                    pct,
                ]
            )
        t = Table(rows, colWidths=[102 * mm, 24 * mm, 24 * mm, 28 * mm])
        t.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), ROYAL_BLUE),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, SURFACE_LIGHT]),
                    ("GRID", (0, 0), (-1, -1), 0.4, BORDER_LIGHT),
                    ("ALIGN", (1, 0), (-1, -1), "CENTER"),
                    ("TOPPADDING", (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.append(t)

    # ── Section-Wise Analysis ───────────────────────────────────────────────────
    section_scores = analysis_data.get("section_scores") or {}
    if section_scores:
        story.append(Paragraph("Section-wise Analysis", section_heading))
        rows = [["Section", "Score", "Status", "Key Finding"]]
        for sec in section_scores.values():
            issues = sec.get("issues") or []
            evidence = sec.get("evidence") or []
            note = issues[0] if issues else (evidence[0] if evidence else "")
            rows.append(
                [
                    Paragraph(f"<b>{_safe(sec.get('label'))}</b>", body_style),
                    Paragraph(
                        f"<font color='{_score_color(float(sec.get('score', 0))).hexval()}'><b>{float(sec.get('score', 0)):.0f}/100</b></font>",
                        body_style,
                    ),
                    Paragraph(_safe(sec.get("status")), body_style),
                    Paragraph(_safe(note), muted_style),
                ]
            )
        t = Table(rows, colWidths=[38 * mm, 22 * mm, 28 * mm, 90 * mm])
        t.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), DARK_HEADER),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, 0), 9),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, SURFACE_LIGHT]),
                    ("GRID", (0, 0), (-1, -1), 0.4, BORDER_LIGHT),
                    ("TOPPADDING", (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.append(t)

    # ── ATS Compatibility Issues ────────────────────────────────────────────────
    compat = analysis_data.get("ats_compatibility") or {}
    checks = compat.get("checks") or []
    flagged = [c for c in checks if c.get("status") in ("issue", "warning")]
    story.append(Paragraph("ATS Compatibility Findings", section_heading))
    if flagged:
        for c in flagged:
            tag = "ISSUE" if c["status"] == "issue" else "WARNING"
            col = "#DC2626" if c["status"] == "issue" else "#D97706"
            story.append(
                Paragraph(
                    f"<font color='{col}'><b>[{tag}]</b></font> <b>{_safe(c.get('title'))}:</b> {_safe(c.get('detail'))}",
                    body_style,
                )
            )
            story.append(Spacer(1, 3))
    else:
        story.append(
            Paragraph(
                "No major ATS formatting or parsing issues were flagged by automated layout checks.",
                body_style,
            )
        )

    # ── Keyword Analysis ────────────────────────────────────────────────────────
    kw = analysis_data.get("keyword_results") or {}
    story.append(Paragraph("Keyword & Skills Analysis", section_heading))
    matching = kw.get("matching_keywords") or []
    missing = kw.get("missing_keywords") or []
    tech_skills = kw.get("important_technical_skills") or []

    if kw.get("has_job_description"):
        story.append(
            Paragraph(
                f"<b>Matching Keywords ({len(matching)}):</b> {_safe(', '.join(matching) or 'None detected')}",
                body_style,
            )
        )
        story.append(Spacer(1, 3))
        story.append(
            Paragraph(
                f"<b>Missing Keywords ({len(missing)}):</b> {_safe(', '.join(missing) or 'None flagged')}",
                body_style,
            )
        )
    else:
        story.append(
            Paragraph(
                f"<b>Detected Technical Skills ({len(tech_skills)}):</b> {_safe(', '.join(tech_skills) or 'None detected')}",
                body_style,
            )
        )
        story.append(Spacer(1, 2))
        story.append(Paragraph(_safe(kw.get("note", "")), muted_style))

    # ── Recommendations ─────────────────────────────────────────────────────────
    recs = analysis_data.get("recommendations") or []
    if recs:
        story.append(Paragraph("Actionable Recommendations", section_heading))
        for idx, rec in enumerate(recs[:12], start=1):
            prio = str(rec.get("priority", "medium")).upper()
            src = "AI Insight" if rec.get("source") == "ai" else "Rule-Based Check"
            story.append(
                Paragraph(
                    f"<b>{idx}. [{prio}] {_safe(rec.get('title'))}</b> "
                    f"<font color='#64748B' size='8'>({_safe(src)})</font><br/>"
                    f"{_safe(rec.get('description'))}",
                    body_style,
                )
            )
            if rec.get("example"):
                story.append(Paragraph(f"<i>Example: {_safe(rec['example'])}</i>", muted_style))
            story.append(Spacer(1, 4))

    # ── Disclosure & Disclaimer ─────────────────────────────────────────────────
    story.append(Spacer(1, 8))
    story.append(HRFlowable(width="100%", thickness=0.6, color=BORDER_LIGHT))
    story.append(Spacer(1, 5))
    disclosure = (analysis_data.get("processing_disclosure") or {}).get("message", "")
    disclaimer = scoring_method.get(
        "disclaimer",
        "Scores are transparent heuristic estimates and do not predict hiring outcomes.",
    )
    story.append(Paragraph(f"<b>Methodology Notice:</b> {_safe(disclaimer)}", muted_style))
    if disclosure:
        story.append(Paragraph(f"<b>Privacy & AI Disclosure:</b> {_safe(disclosure)}", muted_style))

    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
