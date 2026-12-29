"""NLP engine for section detection, entity extraction, keyword matching, and semantic similarity."""

from __future__ import annotations

import logging
import re
from collections import Counter
from typing import Any, Dict, List, Set, Tuple

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# Lazy-loaded SentenceTransformer instance (only if enabled & installed)
_ST_MODEL = None
_ST_LOAD_ATTEMPTED = False


def _get_sentence_transformer():
    global _ST_MODEL, _ST_LOAD_ATTEMPTED
    if not settings.enable_sentence_transformers:
        return None
    if _ST_LOAD_ATTEMPTED:
        return _ST_MODEL
    _ST_LOAD_ATTEMPTED = True
    try:
        from sentence_transformers import SentenceTransformer

        _ST_MODEL = SentenceTransformer(settings.sentence_transformer_model)
        logger.info("Loaded SentenceTransformer model: %s", settings.sentence_transformer_model)
    except Exception as exc:
        logger.warning(
            "SentenceTransformers unavailable (%s); falling back to TF-IDF cosine similarity.", exc
        )
        _ST_MODEL = None
    return _ST_MODEL


# ── Curated Skills & Domain Taxonomy ────────────────────────────────────────────

TECHNICAL_SKILLS: List[str] = [
    # Languages
    "python", "java", "javascript", "typescript", "c++", "c#", "go", "golang", "rust",
    "ruby", "php", "swift", "kotlin", "scala", "r", "sql", "bash", "shell", "powershell",
    "html", "css", "sass", "less", "graphql", "matlab", "dart",
    # Frontend
    "react", "react.js", "next.js", "vue", "vue.js", "angular", "svelte", "redux",
    "tailwind css", "tailwindcss", "bootstrap", "material ui", "webpack", "vite",
    "framer motion", "three.js", "storybook", "cypress", "playwright", "jest", "vitest",
    # Backend & APIs
    "node.js", "nodejs", "express", "express.js", "fastapi", "django", "flask",
    "spring boot", "asp.net", "dotnet", ".net", "laravel", "rails", "ruby on rails",
    "rest api", "restful api", "grpc", "websockets", "microservices", "oauth", "jwt",
    "pydantic", "sqlalchemy", "prisma", "celery", "rabbitmq", "kafka",
    # Databases
    "postgresql", "postgres", "mysql", "sqlite", "mongodb", "redis", "elasticsearch",
    "dynamodb", "firebase", "supabase", "cassandra", "oracle", "sql server", "bigquery",
    "snowflake", "neo4j",
    # Cloud & DevOps
    "aws", "amazon web services", "azure", "gcp", "google cloud", "docker", "kubernetes",
    "terraform", "ansible", "jenkins", "github actions", "gitlab ci", "ci/cd", "nginx",
    "linux", "unix", "serverless", "lambda", "ec2", "s3", "rds", "ecs", "eks",
    "prometheus", "grafana", "datadog", "sentry", "vercel", "render", "railway", "heroku",
    "netlify", "cloudflare", "git", "github", "gitlab",
    # AI / ML / Data
    "machine learning", "deep learning", "nlp", "natural language processing",
    "computer vision", "tensorflow", "pytorch", "scikit-learn", "sklearn", "keras",
    "pandas", "numpy", "scipy", "matplotlib", "seaborn", "plotly", "tableau", "power bi",
    "hugging face", "transformers", "sentence transformers", "langchain", "openai", "llm",
    "rag", "embeddings", "spacy", "nltk", "xgboost", "lightgbm", "apache spark", "pyspark",
    "airflow", "dbt", "etl", "data pipeline", "statistics", "a/b testing", "ocr", "tesseract",
    # Mobile & Other
    "react native", "flutter", "android", "ios", "xcode", "postman", "swagger", "openapi",
    "jira", "confluence", "figma", "agile", "scrum", "kanban", "tdd", "unit testing",
    "integration testing", "security", "owasp", "penetration testing", "blockchain",
    "solidity", "web3", "system design", "distributed systems", "data structures", "algorithms",
]

SOFT_SKILLS: List[str] = [
    "communication", "leadership", "collaboration", "teamwork", "problem solving",
    "problem-solving", "critical thinking", "analytical", "adaptability", "ownership",
    "mentoring", "stakeholder management", "project management", "time management",
    "cross-functional", "decision making", "conflict resolution", "negotiation",
    "presentation", "attention to detail", "strategic thinking", "initiative",
]

STRONG_ACTION_VERBS: Set[str] = {
    "architected", "accelerated", "automated", "built", "collaborated", "consolidated",
    "coordinated", "created", "decreased", "delivered", "deployed", "designed", "developed",
    "directed", "eliminated", "engineered", "enhanced", "established", "evaluated", "executed",
    "expanded", "generated", "implemented", "improved", "increased", "initiated", "integrated",
    "launched", "led", "maintained", "mentored", "migrated", "modeled", "modernized",
    "monitored", "negotiated", "optimized", "orchestrated", "overhauled", "pioneered",
    "produced", "programmed", "published", "reduced", "refactored", "resolved", "scaled",
    "secured", "simplified", "spearheaded", "standardized", "streamlined", "strengthened",
    "tested", "trained", "transformed", "upgraded", "validated",
}

WEAK_PHRASES: List[str] = [
    "responsible for", "worked on", "helped with", "assisted in", "duties included",
    "tasked with", "involved in", "various tasks", "etc.", "hardworking", "team player",
    "go-getter", "self-starter", "think outside the box", "synergy", "results-driven",
    "detail-oriented", "passionate about", "references available upon request",
    "i am a", "my name is",
]

STOPWORDS: Set[str] = {
    "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with",
    "by", "from", "as", "is", "was", "are", "were", "be", "been", "being", "have", "has",
    "had", "do", "does", "did", "will", "would", "could", "should", "may", "might", "must",
    "can", "that", "this", "these", "those", "it", "its", "they", "them", "their", "we",
    "our", "you", "your", "i", "my", "me", "he", "she", "his", "her", "who", "whom", "which",
    "what", "when", "where", "why", "how", "all", "any", "both", "each", "more", "most",
    "other", "some", "such", "no", "nor", "not", "only", "own", "same", "so", "than", "too",
    "very", "just", "also", "about", "into", "over", "after", "before", "between", "under",
    "above", "through", "during", "using", "used", "work", "working", "experience", "years",
    "year", "role", "job", "company", "team", "ability", "strong", "skills", "knowledge",
    "including", "required", "preferred", "plus", "good", "great", "well", "new", "make",
    "like", "one", "two", "three", "etc", "via", "per", "across", "within", "multiple",
    "ensure", "support", "help", "looking", "seeking", "join", "build", "develop", "create",
    "manage", "high", "large", "end", "fast", "paced", "environment", "candidate", "position",
    "apply", "degree", "bachelor", "master", "related", "field", "equivalent", "minimum",
    "responsibilities", "qualifications", "requirements", "benefits", "salary", "equal",
    "opportunity", "employer", "applicant", "please", "resume", "cv", "full", "time", "remote",
    "hybrid", "onsite", "day", "week", "month", "projects", "project", "based", "level",
}

SECTION_PATTERNS: Dict[str, List[str]] = {
    "summary": [
        r"^(professional\s+)?summary$",
        r"^(career\s+)?objective$",
        r"^(executive\s+)?profile$",
        r"^about(\s+me)?$",
        r"^overview$",
    ],
    "education": [
        r"^education(\s*&\s*qualifications)?$",
        r"^academic(\s+background|\s+history|\s+qualifications)?$",
        r"^qualifications$",
    ],
    "skills": [
        r"^(technical\s+|core\s+|key\s+)?skills(\s*&\s*tools|\s*&\s*competencies|\s*&\s*technologies)?$",
        r"^technologies(\s*&\s*tools)?$",
        r"^tech\s+stack$",
        r"^competencies$",
        r"^tools\s*&\s*technologies$",
    ],
    "experience": [
        r"^(work\s+|professional\s+|relevant\s+|employment\s+)?experience$",
        r"^employment(\s+history)?$",
        r"^career\s+history$",
        r"^internships?$",
    ],
    "projects": [
        r"^(key\s+|selected\s+|personal\s+|academic\s+|notable\s+)?projects?$",
        r"^portfolio$",
    ],
    "certifications": [
        r"^certifications?(\s*&\s*licenses?|\s*&\s*courses?)?$",
        r"^licenses?(\s*&\s*certifications?)?$",
        r"^certificates?$",
        r"^courses?(\s*&\s*certifications?)?$",
        r"^training(\s*&\s*certifications?)?$",
    ],
    "awards": [
        r"^(awards?|honors?|achievements?|publications?|volunteer(ing)?)$",
    ],
}

# Normalization aliases for canonical skill matching
SKILL_ALIASES: Dict[str, str] = {
    "reactjs": "react",
    "react.js": "react",
    "nextjs": "next.js",
    "vuejs": "vue.js",
    "vue": "vue.js",
    "nodejs": "node.js",
    "expressjs": "express.js",
    "express": "express.js",
    "postgres": "postgresql",
    "sklearn": "scikit-learn",
    "tailwindcss": "tailwind css",
    "golang": "go",
    "amazon web services": "aws",
    "google cloud": "gcp",
    "restful api": "rest api",
    "dotnet": ".net",
    "natural language processing": "nlp",
    "problem-solving": "problem solving",
    "gitlab ci": "ci/cd",
}


def _normalize_skill(skill: str) -> str:
    s = skill.lower().strip()
    return SKILL_ALIASES.get(s, s)


def _skill_regex(term: str) -> re.Pattern:
    escaped = re.escape(term)
    # Handle tokens with punctuation like c++, c#, .net, node.js
    prefix = r"(?<!\w)" if re.match(r"^\w", term) else r"(?<!\w)"
    suffix = r"(?!\w)" if re.search(r"\w$", term) else r"(?!\w)"
    return re.compile(f"{prefix}{escaped}{suffix}", re.IGNORECASE)


_COMPILED_TECH_SKILLS = [(s, _skill_regex(s)) for s in TECHNICAL_SKILLS]
_COMPILED_SOFT_SKILLS = [(s, _skill_regex(s)) for s in SOFT_SKILLS]


def extract_contact_info(text: str) -> Dict[str, Any]:
    """Detect presence and values of contact signals without leaking private logs."""
    email_match = re.search(r"\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b", text)
    phone_match = re.search(
        r"(?:(?:\+?\d{1,3}[\s.\-]?)?(?:\(?\d{2,4}\)?[\s.\-]?)\d{3,4}[\s.\-]?\d{3,4})",
        text,
    )
    # Avoid matching pure year ranges like 2020-2024 as phone numbers
    phone_val = None
    if phone_match:
        digits = re.sub(r"\D", "", phone_match.group(0))
        if 7 <= len(digits) <= 15:
            phone_val = phone_match.group(0).strip()

    linkedin = bool(re.search(r"(linkedin\.com/in/|linkedin\.com/|linkedin\b)", text, re.IGNORECASE))
    github = bool(re.search(r"(github\.com/|gitlab\.com/|github\b)", text, re.IGNORECASE))
    portfolio = bool(
        re.search(
            r"(portfolio|behance\.net|dribbble\.com|vercel\.app|netlify\.app|https?://(?!.*linkedin)(?!.*github)\S+)",
            text,
            re.IGNORECASE,
        )
    )
    # Location hint (City, ST or common country keywords in top 600 chars)
    top_chunk = text[:600]
    location = bool(
        re.search(r"\b[A-Z][a-z]+(?:[\s\-][A-Z][a-z]+)?,\s*[A-Z]{2}\b", top_chunk)
        or re.search(
            r"\b(India|USA|United States|UK|United Kingdom|Canada|Germany|Australia|Singapore|Remote|Bangalore|Bengaluru|Mumbai|Delhi|Hyderabad|Pune|Chennai|New York|San Francisco|London|Toronto|Austin|Seattle)\b",
            top_chunk,
            re.IGNORECASE,
        )
    )

    return {
        "has_email": bool(email_match),
        "email_detected": email_match.group(0) if email_match else None,
        "has_phone": bool(phone_val),
        "phone_detected": phone_val,
        "has_linkedin": linkedin,
        "has_github": github,
        "has_portfolio": portfolio,
        "has_location": location,
    }


def detect_sections(text: str) -> Dict[str, Any]:
    """Segment resume text into standard ATS sections using heading heuristics."""
    lines = text.splitlines()
    found_headings: List[Tuple[int, str, str]] = []  # (line_idx, section_key, raw_heading)

    for idx, raw_line in enumerate(lines):
        stripped = raw_line.strip()
        if not stripped or len(stripped) > 55:
            continue
        # Remove trailing colons, leading bullets/hashes/numbers
        candidate = re.sub(r"^[\d.#*\-•▪\s]+", "", stripped)
        candidate = re.sub(r"[:\-–—|\s]+$", "", candidate).strip()
        if not candidate or len(candidate.split()) > 5:
            continue
        # Ignore full lowercase sentences with punctuation
        if candidate.endswith(".") or "," in candidate:
            continue

        for sec_key, patterns in SECTION_PATTERNS.items():
            if any(re.match(pat, candidate, re.IGNORECASE) for pat in patterns):
                found_headings.append((idx, sec_key, stripped))
                break

    sections: Dict[str, str] = {}
    heading_labels: Dict[str, str] = {}
    for i, (line_idx, sec_key, raw_heading) in enumerate(found_headings):
        next_idx = found_headings[i + 1][0] if i + 1 < len(found_headings) else len(lines)
        body = "\n".join(lines[line_idx + 1 : next_idx]).strip()
        if sec_key in sections:
            sections[sec_key] = (sections[sec_key] + "\n" + body).strip()
        else:
            sections[sec_key] = body
            heading_labels[sec_key] = raw_heading

    # Infer summary from top lines if no explicit heading exists
    inferred_summary = False
    if "summary" not in sections and found_headings:
        top_lines = [
            l.strip()
            for l in lines[: found_headings[0][0]]
            if l.strip() and not re.search(r"@|\+?\d[\d\s\-]{7,}|linkedin|github", l, re.I)
        ]
        # Skip likely name line (short first line)
        intro = " ".join(top_lines[1:] if len(top_lines) > 1 else [])
        if len(intro.split()) >= 15:
            sections["summary"] = intro
            inferred_summary = True

    return {
        "sections": sections,
        "headings_detected": heading_labels,
        "heading_count": len(found_headings),
        "inferred_summary": inferred_summary,
        "ordered_keys": [h[1] for h in found_headings],
    }


def extract_skills(text: str) -> Dict[str, Any]:
    """Extract canonical technical and soft skills with frequency counts."""
    tech_counts: Counter = Counter()
    soft_counts: Counter = Counter()

    for skill, regex in _COMPILED_TECH_SKILLS:
        matches = regex.findall(text)
        if matches:
            canon = _normalize_skill(skill)
            tech_counts[canon] += len(matches)

    for skill, regex in _COMPILED_SOFT_SKILLS:
        matches = regex.findall(text)
        if matches:
            canon = _normalize_skill(skill)
            soft_counts[canon] += len(matches)

    return {
        "technical_skills": [k for k, _ in tech_counts.most_common()],
        "soft_skills": [k for k, _ in soft_counts.most_common()],
        "technical_counts": dict(tech_counts.most_common(40)),
        "soft_counts": dict(soft_counts.most_common(20)),
    }


def extract_keywords_from_text(text: str, top_n: int = 30) -> List[Tuple[str, int]]:
    """Extract domain-meaningful keywords and frequent technical bigrams from text."""
    lower = text.lower()
    found: Counter = Counter()

    # Always prioritize recognized technical skills first
    for skill, regex in _COMPILED_TECH_SKILLS:
        hits = regex.findall(lower)
        if hits:
            canon = _normalize_skill(skill)
            found[canon] += len(hits)

    # Also capture important capitalized acronyms (API, SDK, LLM, SaaS, ERP, CRM, etc.)
    acronyms = re.findall(r"\b[A-Z]{2,6}\b", text)
    ignore_acronyms = {
        "USA", "PDF", "DOCX", "THE", "AND", "FOR", "WITH", "GPA", "CGPA", "DOB",
        "INC", "LLC", "LTD", "EST", "PST", "UTC", "IST", "JAN", "FEB", "MAR", "APR",
        "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC", "HTTP", "HTTPS", "WWW",
    }
    for acr in acronyms:
        if acr not in ignore_acronyms:
            found[acr.lower()] += 1

    # Add meaningful content unigrams not in stopwords
    tokens = re.findall(r"\b[a-z][a-z0-9+#.\-]{2,24}\b", lower)
    for tok in tokens:
        if tok in STOPWORDS or tok.isdigit():
            continue
        if len(tok) < 3:
            continue
        # Only bump if not already counted as part of a multi-word skill
        if tok not in found:
            found[tok] += 1

    # Rank technical skills higher so generic job-posting prose doesn't dominate
    tech_set = {_normalize_skill(s) for s in TECHNICAL_SKILLS}
    ranked = sorted(
        found.items(),
        key=lambda kv: (1 if kv[0] in tech_set else 0, kv[1], len(kv[0])),
        reverse=True,
    )
    return ranked[:top_n]


def compute_semantic_similarity(resume_text: str, jd_text: str) -> Tuple[float, str]:
    """Compute similarity (0..100) using SentenceTransformers if enabled, else TF-IDF cosine."""
    if not resume_text.strip() or not jd_text.strip():
        return 0.0, "none"

    model = _get_sentence_transformer()
    if model is not None:
        try:
            # Truncate overly long text to preserve salient content
            vecs = model.encode([resume_text[:6000], jd_text[:6000]], normalize_embeddings=True)
            sim = float(np.dot(vecs[0], vecs[1]))
            # Calibrate cosine range [0.15, 0.85] -> [0, 100] gently without inflating
            calibrated = max(0.0, min(100.0, round(sim * 100.0, 1)))
            return calibrated, f"sentence-transformers ({settings.sentence_transformer_model})"
        except Exception as exc:
            logger.warning("SentenceTransformer encoding failed: %s", exc)

    try:
        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            sublinear_tf=True,
            max_features=4000,
            token_pattern=r"(?u)\b[a-zA-Z0-9][a-zA-Z0-9+#.\-]*\b",
        )
        matrix = vectorizer.fit_transform([resume_text, jd_text])
        raw_sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
        # TF-IDF cosine on resume vs JD is naturally conservative (~0.10-0.65); map transparently
        score = max(0.0, min(100.0, round(raw_sim * 100.0 * 1.45, 1)))
        return score, "tfidf-cosine-similarity (1-2 ngrams)"
    except Exception as exc:
        logger.warning("TF-IDF similarity computation failed: %s", exc)
        return 0.0, "unavailable"


def analyze_content_quality(text: str, sections: Dict[str, str]) -> Dict[str, Any]:
    """Measure readability, bullet structure, action verbs, quantification, and filler phrases."""
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    words = text.split()
    word_count = len(words)
    sentences = [s.strip() for s in re.split(r"[.!?]+", text) if len(s.strip().split()) >= 4]
    avg_sentence_len = round(sum(len(s.split()) for s in sentences) / len(sentences), 1) if sentences else 0.0

    bullet_lines = [
        l for l in lines if re.match(r"^([•\-*▪◦‣–—]|\d+[.)])\s+", l)
    ]

    # Action verb coverage in bullet lines and experience/project sections
    target_text = "\n".join(
        [
            sections.get("experience", ""),
            sections.get("projects", ""),
        ]
    ).strip() or text

    lower_target = target_text.lower()
    verbs_found = sorted(
        verb for verb in STRONG_ACTION_VERBS if re.search(rf"\b{verb}\b", lower_target)
    )

    # Quantified impact signals (percentages, $, multipliers, scale like 1.2M+, latency, user counts)
    metrics_matches = re.findall(
        r"(?:\b\d+(?:\.\d+)?%(?!\w)|\$\s?\d[\d,]*(?:\.\d+)?[KMBkmb]?\+?(?!\w)|\b\d+(?:\.\d+)?x\b|\b\d+(?:\.\d+)?[KMB]\+(?!\w)|\b\d[\d,]*\+\s*(?:users|customers|clients|requests|ms|sec|seconds|minutes|hours|days|projects|engineers|members|students|repos|endpoints|records|rows|orders|sales|tickets|bugs|teams|services|apis)\b|\b\d[\d,]*\s*(?:users|customers|clients|requests|ms|sec|seconds|minutes|hours|days|projects|engineers|members|students|repos|endpoints|records|rows|orders|sales|tickets|bugs)\b)",
        target_text,
        re.IGNORECASE,
    )

    # Weak/filler phrases
    lower_full = text.lower()
    weak_found = [phrase for phrase in WEAK_PHRASES if phrase in lower_full]

    # Date ranges detection (e.g., 2021 - 2024, Jan 2022 - Present)
    date_ranges = re.findall(
        r"\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(19|20)\d{2}\s*(?:[-–—]|to)\s*(?:present|current|now|(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(19|20)\d{2})\b",
        text,
        re.IGNORECASE,
    )

    # Detect pronouns in resume body (first-person pronouns generally discouraged)
    first_person_hits = len(re.findall(r"\b(i|me|my|myself)\b", target_text, re.IGNORECASE))
    # Ignore uppercase standalone "I" Roman numeral headings by using a conservative check
    strict_first_person = len(re.findall(r"\b(my|myself|i am|i have|i was|i built|i worked)\b", lower_full))

    return {
        "word_count": word_count,
        "line_count": len(lines),
        "sentence_count": len(sentences),
        "avg_sentence_length": avg_sentence_len,
        "bullet_count": len(bullet_lines),
        "strong_action_verbs_found": verbs_found,
        "action_verb_count": len(verbs_found),
        "quantified_metrics_count": len(metrics_matches),
        "quantified_examples": metrics_matches[:8],
        "weak_phrases_found": weak_found,
        "date_ranges_count": len(date_ranges),
        "first_person_count": strict_first_person,
        "estimated_pages": max(1, round(word_count / 480, 1)) if word_count else 0,
    }


def analyze_keywords_and_match(
    resume_text: str,
    jd_text: str,
    target_role: str = "",
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """Compare resume keywords/skills against job description (or standalone skill inventory)."""
    resume_skills = extract_skills(resume_text)
    resume_tech_set = set(resume_skills["technical_skills"])
    resume_soft_set = set(resume_skills["soft_skills"])
    resume_kw_ranked = extract_keywords_from_text(resume_text, top_n=35)
    resume_kw_dict = dict(resume_kw_ranked)

    has_jd = bool(jd_text and len(jd_text.strip()) >= 25)
    if not has_jd:
        keyword_results = {
            "has_job_description": False,
            "matching_keywords": [],
            "missing_keywords": [],
            "important_technical_skills": resume_skills["technical_skills"][:25],
            "soft_skills_detected": resume_skills["soft_skills"][:15],
            "keyword_frequency": [
                {"keyword": k, "count": c} for k, c in resume_kw_ranked[:20]
            ],
            "suggested_keywords": [],
            "note": (
                "No job description was provided. Showing technical skills and top keywords detected in your resume. "
                "Add a job description to unlock missing keyword and job match scoring."
            ),
        }
        job_match = {
            "has_job_description": False,
            "target_role": target_role or "",
            "similarity_score": None,
            "similarity_method": "none",
            "keyword_match_rate": None,
            "matching_skills": resume_skills["technical_skills"][:20],
            "missing_skills": [],
            "relevant_experience_note": (
                "Provide a target job description to evaluate role-specific alignment and missing requirements."
            ),
            "alignment_recommendations": [
                "Paste a target job description alongside your resume to compute similarity and missing-skill gaps."
            ],
        }
        return keyword_results, job_match

    # Job Description analysis
    jd_skills = extract_skills(jd_text)
    jd_tech_set = set(jd_skills["technical_skills"])
    jd_soft_set = set(jd_skills["soft_skills"])
    jd_kw_ranked = extract_keywords_from_text(jd_text, top_n=28)
    jd_kw_list = [k for k, _ in jd_kw_ranked]

    matching_tech = sorted(jd_tech_set & resume_tech_set)
    missing_tech = sorted(jd_tech_set - resume_tech_set)
    matching_soft = sorted(jd_soft_set & resume_soft_set)
    missing_soft = sorted(jd_soft_set - resume_soft_set)

    # Check overall keyword coverage (including non-dictionary JD terms)
    lower_resume = resume_text.lower()
    matching_kw: List[str] = []
    missing_kw: List[str] = []

    for kw in jd_kw_list:
        pattern = _skill_regex(kw)
        canon = _normalize_skill(kw)
        if canon in resume_tech_set or canon in resume_soft_set or pattern.search(lower_resume):
            if kw not in matching_kw:
                matching_kw.append(kw)
        else:
            if kw not in missing_kw:
                missing_kw.append(kw)

    total_jd_terms = max(1, len(matching_kw) + len(missing_kw))
    kw_match_rate = round((len(matching_kw) / total_jd_terms) * 100.0, 1)

    skill_denom = len(jd_tech_set)
    skill_match_rate = (
        round((len(matching_tech) / skill_denom) * 100.0, 1)
        if skill_denom > 0
        else kw_match_rate
    )

    sim_score, sim_method = compute_semantic_similarity(resume_text, jd_text)

    # Combined transparent job-match score (blend of semantic similarity, skill overlap, keyword overlap)
    if skill_denom > 0:
        blended_match = round(0.40 * sim_score + 0.40 * skill_match_rate + 0.20 * kw_match_rate, 1)
    else:
        blended_match = round(0.55 * sim_score + 0.45 * kw_match_rate, 1)

    # Build targeted alignment recommendations
    align_recs: List[str] = []
    if missing_tech:
        top_missing = ", ".join(missing_tech[:6])
        align_recs.append(
            f"The job description references technical skills not found in your resume: {top_missing}. "
            "Include only the ones you genuinely have hands-on experience with."
        )
    if target_role and target_role.lower() not in lower_resume:
        align_recs.append(
            f"Consider incorporating your target role title ('{target_role}') naturally in your summary headline if it reflects your experience."
        )
    if kw_match_rate < 55:
        align_recs.append(
            "Mirror exact terminology from the job description in your skills and bullet points where accurate (avoiding keyword stuffing)."
        )
    if not align_recs:
        align_recs.append(
            "Strong keyword alignment with the target job description. Focus on quantifying your impact in top experience bullets."
        )

    keyword_results = {
        "has_job_description": True,
        "matching_keywords": matching_kw[:25],
        "missing_keywords": missing_kw[:25],
        "important_technical_skills": sorted(resume_tech_set)[:25],
        "soft_skills_detected": sorted(resume_soft_set)[:15],
        "keyword_frequency": [
            {"keyword": k, "count": resume_kw_dict.get(k, 0), "jd_count": c}
            for k, c in jd_kw_ranked[:20]
        ],
        "suggested_keywords": (missing_tech + [m for m in missing_kw if m not in missing_tech])[:15],
        "keyword_match_rate": kw_match_rate,
        "technical_skill_match_rate": skill_match_rate,
    }

    job_match = {
        "has_job_description": True,
        "target_role": target_role or "",
        "similarity_score": blended_match,
        "raw_text_similarity": sim_score,
        "similarity_method": sim_method,
        "keyword_match_rate": kw_match_rate,
        "technical_skill_match_rate": skill_match_rate,
        "matching_skills": sorted(set(matching_tech + matching_soft))[:25],
        "missing_skills": sorted(set(missing_tech + missing_soft))[:25],
        "relevant_experience_note": (
            f"Matched {len(matching_tech)} of {len(jd_tech_set)} detected technical skills "
            f"({skill_match_rate:.0f}%)"
            if jd_tech_set
            else f"Matched {len(matching_kw)} of {total_jd_terms} key job description terms ({kw_match_rate:.0f}%)."
        ),
        "alignment_recommendations": align_recs,
    }

    return keyword_results, job_match
