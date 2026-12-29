"""Secure external LLM abstraction with strict anti-fabrication guardrails and honest disclosure."""

from __future__ import annotations

import json
import logging
import re
from typing import Any, Dict, List, Tuple

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

STRICT_SYSTEM_PROMPT = """You are RESUMEX AI, an ethical ATS resume writing assistant.
CRITICAL RULES:
1. NEVER fabricate, invent, or add degrees, certifications, job titles, employers, dates, technologies, skills, metrics, or achievements that are not explicitly present in the user's original text.
2. If a measurable metric would strengthen a bullet, insert a clear placeholder like [X%] or [N users] rather than inventing a number.
3. Preserve factual accuracy strictly. Improve clarity, conciseness, action verbs, ATS keyword phrasing (only using skills already evidenced), and remove filler words.
4. Always return valid JSON matching the requested schema. No markdown fences around JSON.
"""

GERUND_TO_PAST: Dict[str, str] = {
    "maintaining": "Maintained",
    "building": "Built",
    "developing": "Developed",
    "creating": "Created",
    "managing": "Managed",
    "designing": "Designed",
    "implementing": "Implemented",
    "optimizing": "Optimized",
    "improving": "Improved",
    "testing": "Tested",
    "deploying": "Deployed",
    "monitoring": "Monitored",
    "automating": "Automated",
    "integrating": "Integrated",
    "analyzing": "Analyzed",
    "leading": "Led",
    "supporting": "Supported",
    "handling": "Handled",
    "fixing": "Resolved",
    "updating": "Updated",
    "reviewing": "Reviewed",
    "writing": "Authored",
    "running": "Executed",
    "coordinating": "Coordinated",
    "migrating": "Migrated",
    "scaling": "Scaled",
    "delivering": "Delivered",
    "reducing": "Reduced",
}

WEAK_VERB_REPLACEMENTS: List[Tuple[str, str]] = [
    (r"\bresponsible for\s+", "Owned and oversaw "),
    (r"\bworked on\s+", "Contributed to "),
    (r"\bhelped with\s+", "Supported "),
    (r"\bhelped to\s+", "Supported "),
    (r"\bassisted in\s+", "Collaborated on "),
    (r"\bduties included\s+", "Executed "),
    (r"\btasked with\s+", "Delivered "),
    (r"\binvolved in\s+", "Participated in "),
    (r"\bused\s+([a-zA-Z0-9+#.\-/ ]+?)\s+to\s+", r"Leveraged \1 to "),
    (r"\bmade\s+", "Built "),
    (r"\bfixed\s+", "Resolved "),
    (r"\bi am a\s+", ""),
    (r"\bmy name is\s+\S+\s*", ""),
    (r"\bpassionate about\s+", "Focused on "),
    (r"\bresults-driven\s+", ""),
    (r"\bhardworking\s+", ""),
    (r"\bteam player\b", "collaborative contributor"),
    (r"\bthink outside the box\b", "apply creative problem-solving"),
    (r"\bvery good at\s+", "experienced in "),
    (r"\breferences available upon request\.?", ""),
]


def _rewrite_weak_gerund_lead(text: str) -> Tuple[str, bool]:
    """Convert phrases like 'Responsible for maintaining X' -> 'Maintained X' cleanly."""
    pattern = re.compile(
        r"^(?:responsible for|worked on|helped with|assisted in|tasked with|duties included|involved in)\s+([a-z]+ing)\b",
        re.IGNORECASE,
    )
    match = pattern.match(text)
    if not match:
        return text, False
    gerund = match.group(1).lower()
    if gerund in GERUND_TO_PAST:
        replaced = GERUND_TO_PAST[gerund] + text[match.end() :]
        return replaced, True
    # Safe fallback for unknown gerunds: keep grammatical structure
    lead = match.group(0).lower()
    if lead.startswith("responsible for"):
        return f"Oversaw {gerund}{text[match.end():]}", True
    return f"Contributed to {gerund}{text[match.end():]}", True

SUGGESTED_VERBS = [
    "Architected", "Engineered", "Built", "Automated", "Optimized",
    "Streamlined", "Implemented", "Delivered", "Reduced", "Accelerated",
    "Integrated", "Refactored", "Validated", "Scaled", "Led",
]


def get_processing_disclosure(external_ai_used: bool = False) -> Dict[str, Any]:
    """Explicit, honest disclosure about where resume text is processed."""
    configured = settings.ai_configured
    if external_ai_used:
        return {
            "external_ai_configured": True,
            "external_ai_used": True,
            "provider": settings.active_ai_provider_label,
            "message": (
                f"Resume text snippets were transmitted to an external AI provider ({settings.active_ai_provider_label}) "
                "over HTTPS to generate qualitative suggestions. Parsing, section detection, and numeric ATS scoring "
                "ran on the backend server. Original uploaded files were deleted immediately after extraction."
            ),
        }
    if configured:
        return {
            "external_ai_configured": True,
            "external_ai_used": False,
            "provider": settings.active_ai_provider_label,
            "message": (
                f"An external AI provider ({settings.active_ai_provider_label}) is configured, "
                "but this result was produced using local backend rules and NLP scoring only."
            ),
        }
    return {
        "external_ai_configured": False,
        "external_ai_used": False,
        "provider": "None (rule-based mode)",
        "message": (
            "No external AI API key is currently configured on the server. All parsing, scoring, "
            "and recommendations ran locally on the backend using deterministic NLP rules. "
            "Set OPENAI_API_KEY or GEMINI_API_KEY in backend/.env to enable generative AI rewriting."
        ),
    }


def _extract_json_object(raw_text: str) -> Dict[str, Any]:
    cleaned = raw_text.strip()
    # Strip optional ```json fences
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", cleaned, re.DOTALL)
        if match:
            return json.loads(match.group(0))
        raise


async def _call_openai_compatible(user_prompt: str) -> str:
    base_url = settings.ai_base_url.rstrip("/")
    endpoint = f"{base_url}/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.openai_api_key.strip()}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.ai_model,
        "temperature": 0.25,
        "messages": [
            {"role": "system", "content": STRICT_SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
    }
    async with httpx.AsyncClient(timeout=settings.ai_timeout_seconds) as client:
        resp = await client.post(endpoint, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"]


async def _call_gemini(user_prompt: str) -> str:
    model = settings.gemini_model.strip()
    api_key = settings.gemini_api_key.strip()
    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "system_instruction": {"parts": [{"text": STRICT_SYSTEM_PROMPT}]},
        "contents": [{"parts": [{"text": user_prompt}]}],
        "generationConfig": {"temperature": 0.25},
    }
    async with httpx.AsyncClient(timeout=settings.ai_timeout_seconds) as client:
        resp = await client.post(endpoint, params={"key": api_key}, json=payload)
        resp.raise_for_status()
        data = resp.json()
        candidates = data.get("candidates") or []
        if not candidates:
            raise ValueError("Gemini returned no candidates.")
        return candidates[0]["content"]["parts"][0]["text"]


async def _invoke_llm(user_prompt: str) -> str:
    provider = (settings.ai_provider or "none").lower().strip()
    if provider == "openai" and settings.openai_api_key.strip():
        return await _call_openai_compatible(user_prompt)
    if provider == "gemini" and settings.gemini_api_key.strip():
        return await _call_gemini(user_prompt)
    raise RuntimeError("No AI provider configured.")


async def generate_ai_recommendations(
    resume_text: str,
    job_description: str,
    target_role: str,
    missing_keywords: List[str],
    weak_phrases: List[str],
) -> Tuple[List[Dict[str, Any]], bool, List[str]]:
    """Call external LLM for qualitative suggestions if configured. Never invents data."""
    if not settings.ai_configured:
        return [], False, []

    prompt = (
        f"Analyze the following resume excerpt for the target role '{target_role or 'Not specified'}'.\n"
        f"Missing job keywords detected (only suggest adding ones the user truly has): {', '.join(missing_keywords[:12]) or 'None'}.\n"
        f"Weak phrases detected: {', '.join(weak_phrases[:8]) or 'None'}.\n\n"
        "Return a JSON object with this exact shape:\n"
        '{"recommendations": [{"priority": "high|medium|low", "category": "Summary|Experience|Projects|Skills|Writing", '
        '"title": "short action title", "description": "specific honest advice grounded in the excerpt", '
        '"example": "rewritten phrasing using ONLY existing facts or [placeholders] for metrics"}]}\n'
        "Provide 3 to 5 high-value, non-fabricated recommendations.\n\n"
        f"RESUME EXCERPT:\n{resume_text[:4500]}\n\n"
        f"JOB DESCRIPTION EXCERPT:\n{(job_description or 'None provided')[:2000]}"
    )

    try:
        raw = await _invoke_llm(prompt)
        parsed = _extract_json_object(raw)
        items = parsed.get("recommendations") or []
        valid_recs: List[Dict[str, Any]] = []
        for item in items[:5]:
            if not isinstance(item, dict) or not item.get("title") or not item.get("description"):
                continue
            priority = str(item.get("priority", "medium")).lower()
            if priority not in ("high", "medium", "low"):
                priority = "medium"
            valid_recs.append(
                {
                    "priority": priority,
                    "category": str(item.get("category", "AI Insight"))[:40],
                    "title": str(item.get("title"))[:140],
                    "description": str(item.get("description"))[:600],
                    "example": str(item.get("example", ""))[:400],
                    "source": "ai",
                }
            )
        return valid_recs, bool(valid_recs), []
    except Exception as exc:
        logger.warning("External AI recommendation call failed: %s", exc)
        return (
            [],
            False,
            [
                "External AI suggestion service could not be reached. Showing deterministic rule-based recommendations instead."
            ],
        )


def _rule_based_improve(
    section_type: str,
    content: str,
    target_role: str = "",
) -> Dict[str, Any]:
    """Deterministic, honest fallback editor that cleans weak phrasing without inventing facts."""
    lines = [l.rstrip() for l in content.strip().splitlines()]
    improved_lines: List[str] = []
    changes: List[str] = []

    for line in lines:
        stripped = line.strip()
        if not stripped:
            improved_lines.append("")
            continue

        updated = stripped
        # Normalize bullets for experience, project, bullet_points
        prefix = ""
        if section_type in ("experience", "project", "bullet_points"):
            bullet_match = re.match(r"^([•\-*▪◦‣]|\d+[.)])\s+", updated)
            if bullet_match:
                prefix = "• "
                updated = updated[bullet_match.end() :]
            elif len(updated.split()) >= 5 and not updated.endswith(":"):
                prefix = "• "

        # Split sentences cleanly for experience/summary so every weak lead-in converts grammatically
        if section_type in ("experience", "project", "bullet_points"):
            sentences = re.split(r"(?<=[.!?])\s+", updated)
            rebuilt = []
            for sent in sentences:
                s_clean, did_gerund = _rewrite_weak_gerund_lead(sent.strip())
                if did_gerund:
                    msg = "Converted passive lead-in phrases into direct action verbs."
                    if msg not in changes:
                        changes.append(msg)
                rebuilt.append(s_clean)
            updated = " ".join(rebuilt)
        else:
            updated, did_gerund = _rewrite_weak_gerund_lead(updated)
            if did_gerund:
                msg = "Converted passive lead-in phrases into direct action verbs."
                if msg not in changes:
                    changes.append(msg)

        for pattern, replacement in WEAK_VERB_REPLACEMENTS:
            if re.search(pattern, updated, flags=re.IGNORECASE):
                updated = re.sub(pattern, replacement, updated, flags=re.IGNORECASE)
                msg = "Replaced passive or filler phrasing with stronger, direct wording."
                if msg not in changes:
                    changes.append(msg)

        # Remove redundant double spaces
        updated = re.sub(r"\s{2,}", " ", updated).strip()
        if updated and updated[0].islower():
            updated = updated[0].upper() + updated[1:]

        # Clean up leading comma/semicolon after stripping filler
        updated = re.sub(r"^[,;:\s]+", "", updated)

        # Ensure bullets end cleanly without awkward trailing filler
        if section_type in ("experience", "project", "bullet_points") and updated and not updated.endswith((".", ":")):
            updated += "."

        improved_lines.append(f"{prefix}{updated}")

    improved_text = "\n".join(improved_lines).strip()

    if section_type == "skills":
        # Clean, deduplicate, and group skills neatly without inventing new ones
        tokens = [t.strip() for t in re.split(r"[,;\n|•]+", content) if t.strip()]
        seen = set()
        deduped = []
        for tok in tokens:
            low = tok.lower()
            if low not in seen:
                seen.add(low)
                deduped.append(tok)
        if len(deduped) > 1:
            improved_text = ", ".join(deduped)
            changes.append("Deduplicated and formatted skills cleanly into a comma-separated ATS-friendly list.")

    if section_type == "summary" and target_role and target_role.lower() not in improved_text.lower():
        changes.append(
            f"Tip: Consider naturally mentioning your target role ('{target_role}') if it matches your background."
        )

    if not re.search(r"\b\d+(?:\.\d+)?%(?!\w)|\$\d|\b\d+x\b|\b\d+(?:\.\d+)?[KMB]\+(?!\w)", content):
        changes.append(
            "Consider adding truthful measurable metrics (e.g., [X]% reduction, [N] users served) where applicable."
        )

    if improved_text == content.strip() and not changes:
        changes.append("Text already looks concise. Configure an AI API key for deeper generative rewriting.")

    return {
        "section_type": section_type,
        "original_content": content.strip(),
        "improved_content": improved_text,
        "changes_made": changes,
        "action_verbs_suggested": SUGGESTED_VERBS[:8],
        "warnings": [
            "AI provider is not configured on this server (set AI_PROVIDER and API key in backend/.env). "
            "Applied deterministic rule-based cleanup only — no facts or metrics were invented."
        ],
        "mode": "rule_based_fallback",
        "ai_provider": settings.active_ai_provider_label,
        "ai_configured": settings.ai_configured,
        "external_ai_used": False,
        "disclosure": get_processing_disclosure(external_ai_used=False)["message"],
    }


async def improve_resume_content(
    section_type: str,
    content: str,
    target_role: str = "",
    job_description: str = "",
) -> Dict[str, Any]:
    """Improve a resume section using configured LLM, with honest rule-based fallback."""
    if not settings.ai_configured:
        return _rule_based_improve(section_type, content, target_role)

    section_labels = {
        "summary": "Professional Summary",
        "experience": "Work Experience",
        "project": "Project Descriptions",
        "skills": "Technical Skills Presentation",
        "bullet_points": "ATS-Friendly Bullet Points",
    }

    prompt = (
        f"Rewrite and improve the following resume section: {section_labels.get(section_type, section_type)}.\n"
        f"Target Role: {target_role or 'Not specified'}\n"
        f"Job Description Context (for phrasing alignment only — DO NOT invent skills not in the original!): "
        f"{(job_description or 'None provided')[:2500]}\n\n"
        "Strict rule: Do NOT add any technologies, degrees, certifications, job titles, companies, dates, or fake numbers "
        "not present in ORIGINAL CONTENT. Use placeholders like [X%] if suggesting where a user should add their own metric.\n\n"
        "Return a JSON object with this exact shape:\n"
        '{"improved_content": "string", "changes_made": ["string"], "action_verbs_suggested": ["string"]}\n\n'
        f"ORIGINAL CONTENT:\n{content[:8000]}"
    )

    try:
        raw = await _invoke_llm(prompt)
        parsed = _extract_json_object(raw)
        improved = str(parsed.get("improved_content") or "").strip()
        if not improved:
            raise ValueError("AI response did not contain improved_content.")
        changes = [str(c)[:250] for c in (parsed.get("changes_made") or [])[:8]]
        verbs = [str(v)[:30] for v in (parsed.get("action_verbs_suggested") or SUGGESTED_VERBS[:6])[:10]]
        return {
            "section_type": section_type,
            "original_content": content.strip(),
            "improved_content": improved,
            "changes_made": changes or ["Improved clarity, structure, and ATS readability."],
            "action_verbs_suggested": verbs,
            "warnings": [],
            "mode": "ai",
            "ai_provider": settings.active_ai_provider_label,
            "ai_configured": True,
            "external_ai_used": True,
            "disclosure": get_processing_disclosure(external_ai_used=True)["message"],
        }
    except Exception as exc:
        logger.warning("AI improvement request failed: %s", exc)
        fallback = _rule_based_improve(section_type, content, target_role)
        fallback["warnings"] = [
            "The external AI service was temporarily unavailable or misconfigured. "
            "Applied deterministic rule-based cleanup instead — no content was fabricated."
        ]
        return fallback
