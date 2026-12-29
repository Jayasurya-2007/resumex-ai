from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


# ── Auth Schemas ────────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Name must be at least 2 characters.")
        return cleaned

    @field_validator("password")
    @classmethod
    def check_password_strength(cls, v: str) -> str:
        if not any(c.isalpha() for c in v) or not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least one letter and one number.")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UpdateProfileRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Name must be at least 2 characters.")
        return cleaned


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ── Resume Upload / Analysis Schemas ────────────────────────────────────────────

class UploadExtractResponse(BaseModel):
    filename: str
    file_type: str
    file_size_bytes: int
    page_count: int
    word_count: int
    char_count: int
    used_ocr: bool
    extracted_text: str
    layout_signals: Dict[str, Any]
    warnings: List[str] = []
    processing_note: str = (
        "Uploaded file was parsed in temporary storage and immediately deleted after text extraction."
    )


class AnalyzeRequest(BaseModel):
    resume_text: str = Field(..., min_length=30, max_length=120_000)
    filename: str = Field(default="Pasted Resume", max_length=255)
    target_role: Optional[str] = Field(default="", max_length=200)
    job_description: Optional[str] = Field(default="", max_length=40_000)
    layout_signals: Optional[Dict[str, Any]] = None
    save_to_history: bool = True


class ImproveRequest(BaseModel):
    section_type: str = Field(
        ...,
        description="One of: summary, experience, project, skills, bullet_points",
    )
    content: str = Field(..., min_length=10, max_length=15_000)
    target_role: Optional[str] = Field(default="", max_length=200)
    job_description: Optional[str] = Field(default="", max_length=15_000)

    @field_validator("section_type")
    @classmethod
    def validate_section(cls, v: str) -> str:
        allowed = {"summary", "experience", "project", "skills", "bullet_points"}
        val = v.strip().lower()
        if val not in allowed:
            raise ValueError(f"section_type must be one of: {', '.join(sorted(allowed))}")
        return val


class ImproveResponse(BaseModel):
    section_type: str
    original_content: str
    improved_content: str
    changes_made: List[str]
    action_verbs_suggested: List[str]
    warnings: List[str] = []
    mode: str  # "ai" or "rule_based_fallback"
    ai_provider: str
    ai_configured: bool
    external_ai_used: bool
    disclosure: str


class AnalysisHistoryItem(BaseModel):
    id: str
    filename: str
    target_role: Optional[str] = ""
    has_job_description: bool
    overall_score: float
    grade: str
    job_match_score: Optional[float] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AnalysisResultResponse(BaseModel):
    id: Optional[str] = None
    saved: bool = False
    is_guest_preview: bool = False
    filename: str
    target_role: str = ""
    has_job_description: bool
    overall_score: float
    grade: str
    score_explanation: str
    scoring_method: Dict[str, Any]
    section_scores: Dict[str, Any]
    ats_compatibility: Dict[str, Any]
    keyword_results: Dict[str, Any]
    job_match: Dict[str, Any]
    recommendations: List[Dict[str, Any]]
    detected_metadata: Dict[str, Any]
    processing_disclosure: Dict[str, Any]
    created_at: datetime
