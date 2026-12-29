"""Transparent weighted ATS scoring engine (0-100 points).

Weights WITH job description:
- ATS parsing & formatting:          20 pts
- Resume structure:                  15 pts
- Skills relevance:                  20 pts
- Job description keyword matching:  20 pts
- Experience & project relevance:    15 pts
- Readability & content quality:     10 pts
Total = 100 pts.

Weights WITHOUT job description (omits the 20-pt JD keyword bucket and normalizes 80 -> 100):
- ATS parsing & formatting:          25 pts (20 / 80 * 100)
- Resume structure:                  19 pts (15 / 80 * 100 = 18.75 -> 19)
- Skills relevance:                  25 pts (20 / 80 * 100)
- Job description keyword matching:  0 pts  (omitted)
- Experience & project relevance:    19 pts (15 / 80 * 100 = 18.75 -> 19)
- Readability & content quality:     12 pts (10 / 80 * 100 = 12.50 -> 12)
Total = 100 pts.

Every score is calculated deterministically from extracted resume evidence — never random.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional

from app.services.nlp_engine import (
    analyze_content_quality,
    analyze_keywords_and_match,
    detect_sections,
    extract_contact_info,
    extract_skills,
)


def _grade_from_score(score: float) -> str:
    if score >= 85:
        return "Excellent"
    if score >= 70:
        return "Good"
    if score >= 50:
        return "Average"
    return "Needs Improvement"


def _clamp(val: float, low: float = 0.0, high: float = 100.0) -> float:
    return max(low, min(high, val))


def _section_status(score: float) -> str:
    if score >= 80:
        return "Strong"
    if score >= 55:
        return "Fair"
    return "Needs Attention"


def _evaluate_contact_section(contact: Dict[str, Any]) -> Dict[str, Any]:
    score = 0
    evidence = []
    issues = []

    if contact["has_email"]:
        score += 35
        evidence.append("Email address detected.")
    else:
        issues.append("No email address detected. Add a professional email at the top of your resume.")

    if contact["has_phone"]:
        score += 25
        evidence.append("Phone number detected.")
    else:
        issues.append("No phone number detected. Include a reachable phone number.")

    if contact["has_linkedin"]:
        score += 15
        evidence.append("LinkedIn profile reference detected.")
    else:
        issues.append("No LinkedIn profile URL found. Adding one helps recruiters verify your background.")

    if contact["has_github"] or contact["has_portfolio"]:
        score += 15
        evidence.append("GitHub or portfolio link detected.")
    else:
        evidence.append("No GitHub/portfolio URL found (recommended for technical or creative roles).")

    if contact["has_location"]:
        score += 10
        evidence.append("Location/city signal detected.")
    else:
        evidence.append("No city/location detected (optional, helpful for regional roles).")

    return {
        "label": "Contact Information",
        "score": round(_clamp(score), 1),
        "status": _section_status(score),
        "evidence": evidence,
        "issues": issues,
        "assessment_type": "rule_based",
    }


def _evaluate_summary_section(summary_text: str, inferred: bool) -> Dict[str, Any]:
    if not summary_text or len(summary_text.strip()) < 15:
        return {
            "label": "Professional Summary",
            "score": 25.0,
            "status": "Needs Attention",
            "evidence": ["No dedicated Professional Summary section detected."],
            "issues": [
                "Add a concise 2–4 line summary tailored to your target role highlighting core skills and impact."
            ],
            "assessment_type": "rule_based",
        }

    wc = len(summary_text.split())
    score = 55.0
    evidence = [f"Summary section contains {wc} words."]
    issues = []

    if inferred:
        issues.append("Summary was inferred from top text without a clear heading. Add a 'Summary' heading.")
    else:
        score += 15

    if 25 <= wc <= 85:
        score += 25
        evidence.append("Summary length is concise and ATS-friendly (25–85 words).")
    elif 15 <= wc < 25:
        score += 12
        issues.append("Summary is quite brief. Expand slightly with your role focus and top strengths.")
    elif wc > 120:
        score += 5
        issues.append("Summary is lengthy (>120 words). Trim it to 3–4 focused lines.")
    else:
        score += 15

    if re.search(r"\b\d+\+?\s*(years?|yrs?)\b|\b\d+%", summary_text, re.IGNORECASE):
        score += 5
        evidence.append("Summary includes concrete numbers or experience duration.")

    return {
        "label": "Professional Summary",
        "score": round(_clamp(score), 1),
        "status": _section_status(score),
        "evidence": evidence,
        "issues": issues,
        "assessment_type": "rule_based",
    }


def _evaluate_education_section(edu_text: str) -> Dict[str, Any]:
    if not edu_text or len(edu_text.strip()) < 10:
        return {
            "label": "Education",
            "score": 25.0,
            "status": "Needs Attention",
            "evidence": ["No dedicated Education section detected."],
            "issues": ["Add an Education section listing degree, institution, and graduation year."],
            "assessment_type": "rule_based",
        }

    score = 55.0
    evidence = ["Education section detected."]
    issues = []

    if re.search(
        r"\b(b\.?tech|b\.?e\.?|b\.?s\.?|b\.?sc|bachelor|m\.?tech|m\.?s\.?|m\.?sc|master|mba|ph\.?d|diploma|associate|degree|b\.?com|bca|mca)\b",
        edu_text,
        re.IGNORECASE,
    ):
        score += 20
        evidence.append("Degree or qualification keyword detected.")
    else:
        issues.append("Spell out your degree title clearly (e.g., B.S. in Computer Science).")

    if re.search(r"\b(19|20)\d{2}\b", edu_text):
        score += 15
        evidence.append("Graduation/attendance year detected.")
    else:
        issues.append("Include graduation year or expected completion date.")

    if re.search(
        r"\b(university|college|institute|school|academy|polytechnic)\b",
        edu_text,
        re.IGNORECASE,
    ):
        score += 10
        evidence.append("Institution name indicator detected.")

    return {
        "label": "Education",
        "score": round(_clamp(score), 1),
        "status": _section_status(score),
        "evidence": evidence,
        "issues": issues,
        "assessment_type": "rule_based",
    }


def _evaluate_skills_section(
    skills_section_text: str,
    tech_skills: List[str],
    soft_skills: List[str],
) -> Dict[str, Any]:
    has_section = bool(skills_section_text and len(skills_section_text.strip()) >= 8)
    tech_count = len(tech_skills)
    evidence = [f"Detected {tech_count} technical skill(s) and {len(soft_skills)} soft skill(s)."]
    issues = []

    score = 20.0
    if has_section:
        score += 30
        evidence.append("Dedicated Skills section heading detected.")
    else:
        issues.append("Add a dedicated 'Technical Skills' or 'Skills' section for faster ATS parsing.")

    if tech_count >= 10:
        score += 40
    elif tech_count >= 6:
        score += 30
    elif tech_count >= 3:
        score += 18
        issues.append("Consider grouping and listing more role-relevant technical tools and frameworks you use.")
    else:
        issues.append("Very few technical skills were detected. Explicitly list your languages, frameworks, and tools.")

    if len(soft_skills) >= 2:
        score += 10
    elif len(soft_skills) == 0:
        issues.append("Consider demonstrating collaboration or communication skills naturally in your bullets.")

    return {
        "label": "Technical Skills",
        "score": round(_clamp(score), 1),
        "status": _section_status(score),
        "evidence": evidence,
        "issues": issues,
        "assessment_type": "rule_based",
    }


def _evaluate_experience_section(exp_text: str, quality: Dict[str, Any]) -> Dict[str, Any]:
    if not exp_text or len(exp_text.strip()) < 20:
        return {
            "label": "Work Experience",
            "score": 25.0,
            "status": "Needs Attention",
            "evidence": ["No dedicated Work Experience section detected (acceptable for entry-level if Projects are strong)."],
            "issues": [
                "Add a Work Experience or Internships section with role title, organization, dates, and impact-focused bullets."
            ],
            "assessment_type": "rule_based",
        }

    score = 45.0
    evidence = [f"Experience section contains {len(exp_text.split())} words."]
    issues = []

    has_dates = bool(
        re.search(
            r"\b(19|20)\d{2}\s*(?:[-–—]|to)\s*(?:present|current|now|(19|20)\d{2})\b",
            exp_text,
            re.IGNORECASE,
        )
    )
    if has_dates:
        score += 18
        evidence.append("Employment date ranges detected.")
    else:
        issues.append("Add clear start and end dates (e.g., Jun 2022 – Present) for each role.")

    bullets = len([l for l in exp_text.splitlines() if re.match(r"^\s*([•\-*▪◦‣]|\d+[.)])\s+", l)])
    if bullets >= 4:
        score += 15
        evidence.append(f"Found {bullets} structured bullet points.")
    elif bullets >= 1:
        score += 8
        issues.append("Use consistent bullet points for each achievement to improve scannability.")
    else:
        issues.append("Break paragraph descriptions into concise bullet points starting with strong action verbs.")

    metrics = len(
        re.findall(
            r"(?:\b\d+(?:\.\d+)?%(?!\w)|\$\s?\d[\d,]*(?:\.\d+)?[KMBkmb]?\+?(?!\w)|\b\d+(?:\.\d+)?x\b|\b\d+(?:\.\d+)?[KMB]\+(?!\w)|\b\d[\d,]*\+?\s*(?:users|customers|clients|requests|ms|hours|days|projects|engineers|members|services|apis)\b)",
            exp_text,
            re.IGNORECASE,
        )
    )
    if metrics >= 2:
        score += 22
        evidence.append(f"Found {metrics} quantified outcome metric(s).")
    elif metrics == 1:
        score += 12
        issues.append("Quantify more accomplishments with measurable results (%, latency, revenue, or scale).")
    else:
        issues.append("Add measurable impact metrics where truthful (e.g., time saved, users served, error reduction).")

    return {
        "label": "Work Experience",
        "score": round(_clamp(score), 1),
        "status": _section_status(score),
        "evidence": evidence,
        "issues": issues,
        "assessment_type": "rule_based",
    }


def _evaluate_projects_section(proj_text: str) -> Dict[str, Any]:
    if not proj_text or len(proj_text.strip()) < 20:
        return {
            "label": "Projects",
            "score": 30.0,
            "status": "Needs Attention",
            "evidence": ["No dedicated Projects section detected."],
            "issues": ["Adding 2–3 relevant projects with tech stack and outcomes strengthens technical resumes."],
            "assessment_type": "rule_based",
        }

    score = 55.0
    wc = len(proj_text.split())
    evidence = [f"Projects section contains {wc} words."]
    issues = []

    if wc >= 45:
        score += 18
    else:
        issues.append("Expand project descriptions with the problem solved, tools used, and measurable result.")

    if re.search(r"github\.com|gitlab\.com|https?://|demo|live", proj_text, re.IGNORECASE):
        score += 15
        evidence.append("Live demo or repository link detected.")
    else:
        issues.append("Consider adding GitHub or live demo links to notable projects.")

    if re.search(r"\b\d+(?:\.\d+)?%(?!\w)|\b\d+(?:\.\d+)?[KMB]\+(?!\w)|\b\d[\d,]*\+?\s*(?:users|stars|downloads|ms|requests|records)\b", proj_text, re.IGNORECASE):
        score += 12
        evidence.append("Project impact includes measurable metrics.")

    return {
        "label": "Projects",
        "score": round(_clamp(score), 1),
        "status": _section_status(score),
        "evidence": evidence,
        "issues": issues,
        "assessment_type": "rule_based",
    }


def _evaluate_certifications_section(cert_text: str) -> Dict[str, Any]:
    if not cert_text or len(cert_text.strip()) < 8:
        return {
            "label": "Certifications",
            "score": 50.0,
            "status": "Fair",
            "evidence": ["No dedicated Certifications section detected (optional section)."],
            "issues": [
                "If you hold verified certifications (AWS, GCP, Azure, Scrum, etc.), list them with issuer and year."
            ],
            "assessment_type": "rule_based",
        }

    score = 80.0
    evidence = ["Certifications section detected."]
    issues = []
    if re.search(r"\b(19|20)\d{2}\b", cert_text):
        score += 20
        evidence.append("Certification year/date detected.")
    else:
        issues.append("Include the completion year and issuing organization for each certification.")

    return {
        "label": "Certifications",
        "score": round(_clamp(score), 1),
        "status": _section_status(score),
        "evidence": evidence,
        "issues": issues,
        "assessment_type": "rule_based",
    }


def run_ats_analysis(
    resume_text: str,
    job_description: str = "",
    target_role: str = "",
    layout_signals: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Execute full deterministic ATS evaluation and return structured evidence-backed results."""
    layout = layout_signals or {
        "source_type": "pasted_text",
        "page_count": max(1, round(len(resume_text.split()) / 480)),
        "image_count": 0,
        "possible_multi_column": False,
        "possible_tables": 0,
        "icon_or_private_use_chars": len(
            re.findall(r"[\u25a0-\u25ff\u2600-\u27bf\uf000-\uf8ff]", resume_text)
        ),
        "header_footer_contact_risk": False,
        "used_ocr": False,
    }

    contact = extract_contact_info(resume_text)
    section_data = detect_sections(resume_text)
    sections = section_data["sections"]
    skills_data = extract_skills(resume_text)
    quality = analyze_content_quality(resume_text, sections)
    keyword_results, job_match = analyze_keywords_and_match(
        resume_text=resume_text,
        jd_text=job_description or "",
        target_role=target_role or "",
    )

    has_jd = bool(job_description and len(job_description.strip()) >= 25)

    # ── Section-wise Scores (each 0-100) ────────────────────────────────────────
    section_scores = {
        "contact": _evaluate_contact_section(contact),
        "summary": _evaluate_summary_section(
            sections.get("summary", ""), section_data["inferred_summary"]
        ),
        "education": _evaluate_education_section(sections.get("education", "")),
        "skills": _evaluate_skills_section(
            sections.get("skills", ""),
            skills_data["technical_skills"],
            skills_data["soft_skills"],
        ),
        "experience": _evaluate_experience_section(sections.get("experience", ""), quality),
        "projects": _evaluate_projects_section(sections.get("projects", "")),
        "certifications": _evaluate_certifications_section(sections.get("certifications", "")),
    }

    # ── ATS Compatibility Checks (measurable rule-based) ────────────────────────
    compat_checks: List[Dict[str, Any]] = []
    formatting_penalty = 0

    def _add_check(check_id: str, title: str, status: str, detail: str, evidence: str = "", penalty: int = 0):
        nonlocal formatting_penalty
        formatting_penalty += penalty
        compat_checks.append(
            {
                "id": check_id,
                "title": title,
                "status": status,  # pass | warning | issue
                "detail": detail,
                "evidence": evidence,
                "assessment_type": "rule_based",
            }
        )

    # File parsing check
    if layout.get("used_ocr"):
        _add_check(
            "parsing_ocr",
            "Text Extraction & OCR",
            "warning",
            "Text required OCR extraction from scanned image pages. Verify all words and numbers carefully.",
            "Scanned image PDF detected.",
            penalty=12,
        )
    else:
        _add_check(
            "parsing_clean",
            "Text Layer Parseability",
            "pass",
            "Resume text was extracted cleanly as selectable text suitable for ATS ingestion.",
            f"Source type: {str(layout.get('source_type', 'text')).upper()}",
        )

    # Tables check
    tables_n = int(layout.get("possible_tables") or 0)
    if tables_n > 0:
        _add_check(
            "tables",
            "Tables Detected",
            "warning" if tables_n == 1 else "issue",
            f"Detected {tables_n} table structure(s). Some ATS parsers scramble text order inside nested tables.",
            f"{tables_n} table(s) found during layout analysis.",
            penalty=10 if tables_n == 1 else 18,
        )
    else:
        _add_check(
            "tables",
            "Table-Free Layout",
            "pass",
            "No complex table structures detected in document layout.",
        )

    # Multi-column check
    if layout.get("possible_multi_column"):
        _add_check(
            "columns",
            "Multi-Column Layout Risk",
            "warning",
            "Side-by-side text columns were detected. Single-column layouts are read most reliably by legacy ATS parsers.",
            "Overlapping left/right block geometry detected.",
            penalty=12,
        )
    else:
        _add_check(
            "columns",
            "Single-Column Readability",
            "pass",
            "Document appears to follow a linear reading order.",
        )

    # Images check
    img_n = int(layout.get("image_count") or 0)
    if img_n >= 2:
        _add_check(
            "images",
            "Embedded Graphics / Images",
            "warning",
            f"Found {img_n} embedded image(s). ATS parsers cannot read text inside images, skill bars, or icons.",
            f"{img_n} image objects detected.",
            penalty=10,
        )
    elif img_n == 1:
        _add_check(
            "images",
            "Embedded Image Detected",
            "warning",
            "Found 1 embedded image. Ensure critical resume text (like contact info or skills) is not inside it.",
            "1 image object detected.",
            penalty=4,
        )
    else:
        _add_check(
            "images",
            "No Blocking Images",
            "pass",
            "No embedded images or graphic charts detected.",
        )

    # Icon / special glyph check
    glyph_n = int(layout.get("icon_or_private_use_chars") or 0)
    if glyph_n >= 5:
        _add_check(
            "glyphs",
            "Icon / Symbol Characters",
            "warning",
            f"Found {glyph_n} decorative symbol or private-use icon glyph(s) that may render as garbage characters in ATS.",
            f"{glyph_n} non-standard glyphs detected.",
            penalty=6,
        )
    else:
        _add_check(
            "glyphs",
            "Standard Characters",
            "pass",
            "Characters appear clean and standard for ATS tokenization.",
        )

    # Header/footer contact risk
    if layout.get("header_footer_contact_risk"):
        _add_check(
            "header_footer",
            "Header / Footer Placement Risk",
            "warning",
            "Contact-like text was found near page header/footer zones. Some ATS tools skip header/footer regions.",
            "Keep email, phone, and name in the main body area.",
            penalty=8,
        )
    else:
        _add_check(
            "header_footer",
            "Main Body Contact Placement",
            "pass",
            "Contact information is not flagged inside risky margin header/footer zones.",
        )

    # Heading structure
    heading_count = section_data["heading_count"]
    if heading_count >= 4:
        _add_check(
            "headings",
            "Standard Heading Structure",
            "pass",
            f"Detected {heading_count} recognizable standard ATS section headings.",
            ", ".join(section_data["headings_detected"].values()),
        )
    else:
        _add_check(
            "headings",
            "Missing Standard Headings",
            "warning",
            f"Only {heading_count} standard section heading(s) detected. Use clear headings like Summary, Skills, Experience, Projects, and Education.",
            f"Detected headings: {', '.join(section_data['headings_detected'].values()) or 'None'}",
            penalty=12,
        )

    # Contact info check
    if contact["has_email"] and contact["has_phone"]:
        _add_check(
            "contact_basics",
            "Essential Contact Details",
            "pass",
            "Both email address and phone number were detected cleanly.",
        )
    else:
        missing = []
        if not contact["has_email"]:
            missing.append("email")
        if not contact["has_phone"]:
            missing.append("phone number")
        _add_check(
            "contact_basics",
            "Incomplete Contact Information",
            "issue",
            f"Missing detectable {' and '.join(missing)}. Recruiters need both to reach you.",
            penalty=14,
        )

    # Length & readability
    wc = quality["word_count"]
    pages = layout.get("page_count", 1)
    if 250 <= wc <= 1100 and pages <= 2:
        _add_check(
            "length",
            "Optimal Length & Density",
            "pass",
            f"Resume contains {wc} words across ~{pages} page(s), within the recommended range.",
        )
    elif wc < 200:
        _add_check(
            "length",
            "Resume Too Short",
            "warning",
            f"Resume contains only {wc} words. Add detail on your skills, projects, and measurable outcomes.",
            f"{wc} words extracted.",
            penalty=10,
        )
    elif wc > 1350 or pages > 2:
        _add_check(
            "length",
            "Resume Length Warning",
            "warning",
            f"Resume contains {wc} words (~{pages} pages). Consider trimming to 1–2 focused pages unless senior/academic.",
            f"{wc} words / {pages} pages.",
            penalty=6,
        )
    else:
        _add_check(
            "length",
            "Acceptable Length",
            "pass",
            f"Resume contains {wc} words (~{pages} page(s)).",
        )

    # Fonts summary (informational for PDFs)
    fonts = layout.get("fonts") or []
    if fonts:
        _add_check(
            "fonts",
            "PDF Fonts Detected",
            "pass",
            f"Detected {len(fonts)} embedded font family reference(s). Standard sans-serif fonts parse most reliably.",
            ", ".join(fonts[:6]),
        )

    # ── Weighted 100-Point Scoring Breakdown ────────────────────────────────────
    # Raw percentage (0..100) for each of the 6 core dimensions:
    raw_parsing_pct = _clamp(100.0 - formatting_penalty)

    core_presence = sum(
        1
        for k in ("summary", "education", "skills", "experience", "projects")
        if k in sections
    )
    raw_structure_pct = _clamp(
        (core_presence / 5.0) * 70.0
        + (20.0 if contact["has_email"] and contact["has_phone"] else 8.0)
        + (10.0 if "certifications" in sections else 4.0)
    )

    tech_n = len(skills_data["technical_skills"])
    if has_jd and keyword_results.get("technical_skill_match_rate") is not None:
        raw_skills_pct = _clamp(
            0.55 * float(keyword_results["technical_skill_match_rate"])
            + 0.45 * min(100.0, tech_n * 10.0)
        )
    else:
        raw_skills_pct = _clamp(
            (30.0 if "skills" in sections else 10.0) + min(70.0, tech_n * 7.5)
        )

    if has_jd:
        sim_val = float(job_match.get("similarity_score") or 0.0)
        kw_rate = float(keyword_results.get("keyword_match_rate") or 0.0)
        raw_jd_kw_pct = _clamp(0.50 * kw_rate + 0.50 * sim_val)
    else:
        raw_jd_kw_pct = 0.0

    raw_exp_proj_pct = _clamp(
        0.55 * section_scores["experience"]["score"]
        + 0.45 * section_scores["projects"]["score"]
    )

    # Readability & content quality
    read_score = 45.0
    if 250 <= wc <= 1150:
        read_score += 18
    elif wc >= 150:
        read_score += 8
    read_score += min(18.0, quality["action_verb_count"] * 3.0)
    read_score += min(14.0, quality["quantified_metrics_count"] * 4.5)
    if quality["bullet_count"] >= 4:
        read_score += 5
    read_score -= min(18.0, len(quality["weak_phrases_found"]) * 4.5)
    read_score -= min(10.0, quality["first_person_count"] * 2.5)
    raw_readability_pct = _clamp(read_score)

    # Weight distribution (transparent & exact sum = 100)
    if has_jd:
        weights = {
            "parsing_formatting": 20,
            "structure": 15,
            "skills_relevance": 20,
            "jd_keyword_matching": 20,
            "experience_projects": 15,
            "readability_quality": 10,
        }
        mode_note = (
            "Weighted across all 6 categories (100 points total) using your resume and the provided job description."
        )
    else:
        weights = {
            "parsing_formatting": 25,
            "structure": 19,
            "skills_relevance": 25,
            "jd_keyword_matching": 0,
            "experience_projects": 19,
            "readability_quality": 12,
        }
        mode_note = (
            "No job description was provided, so the 20-point job description keyword category was omitted "
            "and the remaining 80 points were proportionally redistributed to total 100 points."
        )

    raw_pcts = {
        "parsing_formatting": raw_parsing_pct,
        "structure": raw_structure_pct,
        "skills_relevance": raw_skills_pct,
        "jd_keyword_matching": raw_jd_kw_pct,
        "experience_projects": raw_exp_proj_pct,
        "readability_quality": raw_readability_pct,
    }

    labels = {
        "parsing_formatting": "ATS Parsing & Formatting",
        "structure": "Resume Structure",
        "skills_relevance": "Skills Relevance",
        "jd_keyword_matching": "Job Description Keyword Matching",
        "experience_projects": "Experience & Project Relevance",
        "readability_quality": "Readability & Content Quality",
    }

    breakdown = []
    total_points = 0.0
    for key in (
        "parsing_formatting",
        "structure",
        "skills_relevance",
        "jd_keyword_matching",
        "experience_projects",
        "readability_quality",
    ):
        max_pts = weights[key]
        earned = round((raw_pcts[key] / 100.0) * max_pts, 1) if max_pts > 0 else 0.0
        total_points += earned
        breakdown.append(
            {
                "key": key,
                "label": labels[key],
                "max_points": max_pts,
                "earned_points": earned,
                "percentage": round(raw_pcts[key], 1) if max_pts > 0 else None,
                "omitted": max_pts == 0,
                "assessment_type": "rule_based",
            }
        )

    overall_score = round(_clamp(total_points), 1)
    grade = _grade_from_score(overall_score)

    # Concise, honest score explanation
    strengths = [b["label"] for b in breakdown if not b["omitted"] and (b["percentage"] or 0) >= 75]
    weak_areas = [b["label"] for b in breakdown if not b["omitted"] and (b["percentage"] or 0) < 60]
    explanation_parts = [f"Scored {overall_score}/100 ({grade})."]
    if strengths:
        explanation_parts.append(f"Strongest areas: {', '.join(strengths[:2])}.")
    if weak_areas:
        explanation_parts.append(f"Focus improvements on: {', '.join(weak_areas[:2])}.")
    explanation_parts.append(
        "This score reflects measurable parsing, structure, keyword, and quality heuristics — it does not predict hiring decisions."
    )
    score_explanation = " ".join(explanation_parts)

    # ── Rule-based Actionable Recommendations ───────────────────────────────────
    rule_recommendations: List[Dict[str, Any]] = []

    def _add_rec(priority: str, category: str, title: str, description: str, example: str = "", source: str = "rule_based"):
        rule_recommendations.append(
            {
                "priority": priority,  # high | medium | low
                "category": category,
                "title": title,
                "description": description,
                "example": example,
                "source": source,  # rule_based | ai
            }
        )

    # Prioritize critical parsing/contact issues
    if not contact["has_email"] or not contact["has_phone"]:
        _add_rec(
            "high",
            "Contact Information",
            "Complete missing contact details",
            "Ensure both a professional email address and reachable phone number appear in plain text at the top of the main document body.",
        )

    if tables_n > 0 or layout.get("possible_multi_column"):
        _add_rec(
            "high",
            "ATS Formatting",
            "Simplify layout to single-column, table-free format",
            "Tables and multi-column layouts can cause ATS parsers to read columns out of order or skip text. Use standard single-column sections with consistent margins.",
        )

    if "summary" not in sections:
        _add_rec(
            "medium",
            "Structure",
            "Add a targeted Professional Summary",
            "Include a 2–4 line summary at the top highlighting your role focus, core technical skills, and key strengths relevant to the target job.",
            example="Results-focused [Your Role] skilled in [Core Skill 1, Skill 2, Skill 3], experienced in building [type of systems/projects] that improved [metric you actually achieved].",
        )

    if has_jd and keyword_results.get("missing_keywords"):
        top_missing = ", ".join(keyword_results["missing_keywords"][:8])
        _add_rec(
            "high",
            "Keywords",
            "Address missing job description keywords (truthfully)",
            f"These terms appear in the job description but were not detected in your resume: {top_missing}. Add only the skills and tools you genuinely know.",
        )

    if quality["quantified_metrics_count"] < 2:
        _add_rec(
            "high",
            "Impact & Content",
            "Quantify your experience and project outcomes",
            f"Only {quality['quantified_metrics_count']} measurable metric(s) were detected. Concrete numbers help recruiters quickly gauge impact without exaggerating.",
            example="Instead of 'Improved API speed', write 'Optimized SQL queries and caching, reducing API latency by [X]%'.",
        )

    if quality["weak_phrases_found"]:
        sample_weak = ", ".join(f'"{p}"' for p in quality["weak_phrases_found"][:5])
        _add_rec(
            "medium",
            "Writing Quality",
            "Replace weak or filler phrases with strong action verbs",
            f"Detected filler or passive phrases: {sample_weak}. Start bullets with direct verbs such as Engineered, Built, Automated, Reduced, or Led.",
            example="Change 'Responsible for maintaining backend APIs' → 'Maintained and tested REST APIs serving [X] internal users.'",
        )

    if quality["action_verb_count"] < 4:
        _add_rec(
            "medium",
            "Action Verbs",
            "Use stronger action verbs across bullets",
            "Only a few high-impact action verbs were detected. Vary bullet openings with concrete verbs aligned to what you actually delivered.",
        )

    if quality["first_person_count"] > 0:
        _add_rec(
            "low",
            "Tone & Style",
            "Remove first-person pronouns",
            "Avoid 'I', 'my', or 'myself' in resume summaries and bullet points. Start phrases directly with verbs or concise noun phrases.",
        )

    if "projects" not in sections:
        _add_rec(
            "medium",
            "Projects",
            "Add a Projects section to showcase applied skills",
            "Include 2–3 relevant projects specifying the technologies used, your contribution, and any measurable outcome or link.",
        )

    if not contact["has_github"] and not contact["has_linkedin"]:
        _add_rec(
            "low",
            "Contact Information",
            "Add LinkedIn and/or portfolio links",
            "Adding verified professional links helps recruiters review your work directly.",
        )

    if not has_jd:
        _add_rec(
            "low",
            "Job Matching",
            "Run a comparison against a target job description",
            "Job-specific keyword matching was omitted because no job description was supplied. Paste a real posting to reveal missing skills and semantic fit.",
        )

    return {
        "overall_score": overall_score,
        "grade": grade,
        "score_explanation": score_explanation,
        "scoring_method": {
            "has_job_description": has_jd,
            "total_possible_points": 100,
            "note": mode_note,
            "breakdown": breakdown,
            "disclaimer": (
                "ATS compatibility scores are transparent weighted estimates based on document parsing, structure, "
                "keyword alignment, and writing heuristics. They do not guarantee or predict employer hiring outcomes."
            ),
        },
        "section_scores": section_scores,
        "ats_compatibility": {
            "score": round(raw_parsing_pct, 1),
            "checks": compat_checks,
            "issues_count": sum(1 for c in compat_checks if c["status"] == "issue"),
            "warnings_count": sum(1 for c in compat_checks if c["status"] == "warning"),
            "passed_count": sum(1 for c in compat_checks if c["status"] == "pass"),
        },
        "keyword_results": keyword_results,
        "job_match": job_match,
        "recommendations": rule_recommendations,
        "detected_metadata": {
            "word_count": quality["word_count"],
            "page_count": layout.get("page_count", 1),
            "estimated_pages": quality["estimated_pages"],
            "bullet_count": quality["bullet_count"],
            "action_verb_count": quality["action_verb_count"],
            "strong_action_verbs_found": quality["strong_action_verbs_found"][:15],
            "quantified_metrics_count": quality["quantified_metrics_count"],
            "weak_phrases_found": quality["weak_phrases_found"],
            "headings_detected": list(section_data["headings_detected"].values()),
            "contact_summary": {
                "has_email": contact["has_email"],
                "has_phone": contact["has_phone"],
                "has_linkedin": contact["has_linkedin"],
                "has_github": contact["has_github"],
                "has_portfolio": contact["has_portfolio"],
                "has_location": contact["has_location"],
            },
            "source_type": layout.get("source_type", "pasted_text"),
            "used_ocr": bool(layout.get("used_ocr", False)),
            "technical_skills_count": len(skills_data["technical_skills"]),
            "soft_skills_count": len(skills_data["soft_skills"]),
        },
    }
