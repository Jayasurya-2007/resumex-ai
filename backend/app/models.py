import uuid
from datetime import datetime, timezone
from sqlalchemy import DateTime, Float, ForeignKey, Index, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    analyses: Mapped[list["ResumeAnalysis"]] = relationship(
        "ResumeAnalysis",
        back_populates="user",
        cascade="all, delete-orphan",
        order_by="desc(ResumeAnalysis.created_at)",
    )


class ResumeAnalysis(Base):
    """Stores structured ATS analysis results only — never original resume files."""

    __tablename__ = "resume_analyses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    filename: Mapped[str] = mapped_column(String(255), nullable=False, default="Pasted Resume")
    target_role: Mapped[str] = mapped_column(String(200), nullable=True, default="")
    has_job_description: Mapped[bool] = mapped_column(default=False, nullable=False)
    overall_score: Mapped[float] = mapped_column(Float, nullable=False)
    grade: Mapped[str] = mapped_column(String(40), nullable=False)
    section_scores: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    keyword_results: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    job_match_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    recommendations: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    # Full structured breakdown (compatibility checks, score breakdown, evidence, disclosures)
    # without storing the raw uploaded binary file.
    full_report: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    summary_note: Mapped[str] = mapped_column(Text, nullable=True, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    user: Mapped["User"] = relationship("User", back_populates="analyses")

    __table_args__ = (
        Index("ix_resume_analyses_user_created", "user_id", "created_at"),
    )
