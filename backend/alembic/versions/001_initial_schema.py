"""Initial schema: users and resume_analyses tables

Revision ID: 001_initial_schema
Revises:
Create Date: 2026-12-28
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_users_email"), "users", ["email"], unique=True)

    op.create_table(
        "resume_analyses",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("filename", sa.String(length=255), nullable=False),
        sa.Column("target_role", sa.String(length=200), nullable=True),
        sa.Column("has_job_description", sa.Boolean(), nullable=False),
        sa.Column("overall_score", sa.Float(), nullable=False),
        sa.Column("grade", sa.String(length=40), nullable=False),
        sa.Column("section_scores", sa.JSON(), nullable=False),
        sa.Column("keyword_results", sa.JSON(), nullable=False),
        sa.Column("job_match_score", sa.Float(), nullable=True),
        sa.Column("recommendations", sa.JSON(), nullable=False),
        sa.Column("full_report", sa.JSON(), nullable=False),
        sa.Column("summary_note", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_resume_analyses_user_id"), "resume_analyses", ["user_id"], unique=False)
    op.create_index(
        "ix_resume_analyses_user_created",
        "resume_analyses",
        ["user_id", "created_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_resume_analyses_user_created", table_name="resume_analyses")
    op.drop_index(op.f("ix_resume_analyses_user_id"), table_name="resume_analyses")
    op.drop_table("resume_analyses")
    op.drop_index(op.f("ix_users_email"), table_name="users")
    op.drop_table("users")
