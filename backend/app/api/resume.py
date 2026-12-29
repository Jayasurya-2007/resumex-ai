import logging
import re
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import ResumeAnalysis, User
from app.schemas import (
    AnalysisHistoryItem,
    AnalysisResultResponse,
    AnalyzeRequest,
    ImproveRequest,
    ImproveResponse,
    UploadExtractResponse,
)
from app.security import get_current_user, get_optional_user
from app.services.ai_service import (
    generate_ai_recommendations,
    get_processing_disclosure,
    improve_resume_content,
)
from app.services.parser import parse_uploaded_resume
from app.services.report_pdf import generate_pdf_report
from app.services.scorer import run_ats_analysis

logger = logging.getLogger(__name__)
settings = get_settings()
router = APIRouter(prefix="/api/resume", tags=["Resume Analysis"])


def _safe_download_filename(name: str) -> str:
    stem = re.sub(r"\.[^.]+$", "", name or "resume")
    cleaned = re.sub(r"[^a-zA-Z0-9_\-]+", "_", stem).strip("_")[:60] or "resume"
    return f"RESUMEX_AI_Report_{cleaned}.pdf"


def _db_record_to_response(record: ResumeAnalysis) -> AnalysisResultResponse:
    report = record.full_report or {}
    return AnalysisResultResponse(
        id=record.id,
        saved=True,
        is_guest_preview=False,
        filename=record.filename,
        target_role=record.target_role or "",
        has_job_description=record.has_job_description,
        overall_score=record.overall_score,
        grade=record.grade,
        score_explanation=report.get("score_explanation", record.summary_note or ""),
        scoring_method=report.get("scoring_method", {}),
        section_scores=record.section_scores or {},
        ats_compatibility=report.get("ats_compatibility", {}),
        keyword_results=record.keyword_results or {},
        job_match=report.get("job_match", {}),
        recommendations=record.recommendations or [],
        detected_metadata=report.get("detected_metadata", {}),
        processing_disclosure=report.get(
            "processing_disclosure", get_processing_disclosure(external_ai_used=False)
        ),
        created_at=record.created_at,
    )


@router.post("/upload", response_model=UploadExtractResponse)
async def upload_resume(file: UploadFile = File(...)):
    """Validate and extract text + layout signals from PDF, DOCX, or TXT. Temp file is deleted immediately."""
    result = await parse_uploaded_resume(file)
    return UploadExtractResponse(**result)


@router.post("/analyze", response_model=AnalysisResultResponse)
async def analyze_resume(
    payload: AnalyzeRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Run transparent ATS scoring + optional AI recommendations. Supports guest preview or saved history."""
    resume_text = payload.resume_text.strip()
    if len(resume_text) < 30:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Resume text is too short to analyze meaningfully (minimum 30 characters).",
        )

    jd_text = (payload.job_description or "").strip()
    target_role = (payload.target_role or "").strip()

    analysis = run_ats_analysis(
        resume_text=resume_text,
        job_description=jd_text,
        target_role=target_role,
        layout_signals=payload.layout_signals,
    )

    is_guest = current_user is None
    external_ai_used = False
    ai_warnings: List[str] = []

    # Generate AI recommendations for authenticated users when an AI provider is configured
    if not is_guest and settings.ai_configured:
        ai_recs, external_ai_used, ai_warnings = await generate_ai_recommendations(
            resume_text=resume_text,
            job_description=jd_text,
            target_role=target_role,
            missing_keywords=analysis["keyword_results"].get("missing_keywords", []),
            weak_phrases=analysis["detected_metadata"].get("weak_phrases_found", []),
        )
        if ai_recs:
            analysis["recommendations"] = ai_recs + analysis["recommendations"]

    # Limit guest preview recommendations to demonstrate value while encouraging signup
    recommendations = analysis["recommendations"]
    if is_guest and len(recommendations) > 3:
        recommendations = recommendations[:3]

    disclosure = get_processing_disclosure(external_ai_used=external_ai_used)
    if ai_warnings:
        disclosure["warnings"] = ai_warnings

    now = datetime.now(timezone.utc)
    record_id: Optional[str] = None
    saved = False

    if not is_guest and payload.save_to_history:
        full_report = {
            "score_explanation": analysis["score_explanation"],
            "scoring_method": analysis["scoring_method"],
            "ats_compatibility": analysis["ats_compatibility"],
            "job_match": analysis["job_match"],
            "detected_metadata": analysis["detected_metadata"],
            "processing_disclosure": disclosure,
        }
        record = ResumeAnalysis(
            user_id=current_user.id,
            filename=(payload.filename or "Pasted Resume")[:250],
            target_role=target_role[:200],
            has_job_description=analysis["scoring_method"]["has_job_description"],
            overall_score=analysis["overall_score"],
            grade=analysis["grade"],
            section_scores=analysis["section_scores"],
            keyword_results=analysis["keyword_results"],
            job_match_score=analysis["job_match"].get("similarity_score"),
            recommendations=recommendations,
            full_report=full_report,
            summary_note=analysis["score_explanation"],
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        record_id = record.id
        now = record.created_at
        saved = True

    return AnalysisResultResponse(
        id=record_id,
        saved=saved,
        is_guest_preview=is_guest,
        filename=(payload.filename or "Pasted Resume")[:250],
        target_role=target_role,
        has_job_description=analysis["scoring_method"]["has_job_description"],
        overall_score=analysis["overall_score"],
        grade=analysis["grade"],
        score_explanation=analysis["score_explanation"],
        scoring_method=analysis["scoring_method"],
        section_scores=analysis["section_scores"],
        ats_compatibility=analysis["ats_compatibility"],
        keyword_results=analysis["keyword_results"],
        job_match=analysis["job_match"],
        recommendations=recommendations,
        detected_metadata=analysis["detected_metadata"],
        processing_disclosure=disclosure,
        created_at=now,
    )


@router.post("/improve", response_model=ImproveResponse)
async def improve_resume(
    payload: ImproveRequest,
    current_user: User = Depends(get_current_user),
):
    """Improve a resume section using configured AI provider (or honest rule-based cleanup fallback)."""
    result = await improve_resume_content(
        section_type=payload.section_type,
        content=payload.content,
        target_role=payload.target_role or "",
        job_description=payload.job_description or "",
    )
    return ImproveResponse(**result)


@router.get("/history", response_model=List[AnalysisHistoryItem])
def get_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    records = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.user_id == current_user.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .limit(100)
        .all()
    )
    return [AnalysisHistoryItem.model_validate(r) for r in records]


@router.get("/{analysis_id}", response_model=AnalysisResultResponse)
def get_analysis_by_id(
    analysis_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = (
        db.query(ResumeAnalysis)
        .filter(
            ResumeAnalysis.id == analysis_id,
            ResumeAnalysis.user_id == current_user.id,
        )
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis report not found.",
        )
    return _db_record_to_response(record)


@router.delete("/{analysis_id}", status_code=status.HTTP_200_OK)
def delete_analysis(
    analysis_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = (
        db.query(ResumeAnalysis)
        .filter(
            ResumeAnalysis.id == analysis_id,
            ResumeAnalysis.user_id == current_user.id,
        )
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis report not found.",
        )
    db.delete(record)
    db.commit()
    return {"message": "Analysis deleted successfully.", "id": analysis_id}


@router.get("/{analysis_id}/report")
def download_pdf_report(
    analysis_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    record = (
        db.query(ResumeAnalysis)
        .filter(
            ResumeAnalysis.id == analysis_id,
            ResumeAnalysis.user_id == current_user.id,
        )
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis report not found.",
        )

    resp_obj = _db_record_to_response(record)
    pdf_bytes = generate_pdf_report(resp_obj.model_dump())
    download_name = _safe_download_filename(record.filename)

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{download_name}"',
            "X-Content-Type-Options": "nosniff",
        },
    )
