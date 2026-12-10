"""Teams, hiring pipeline, question library and integrity signals.

Existing recruiters each get their own organization (as owner), their tests move
into it, and submitted attempts start in the "to_review" stage.

Revision ID: 0002
Revises: ba59f795a919
"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "0002"
down_revision: str | None = "ba59f795a919"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

org_role = postgresql.ENUM("owner", "admin", "member", name="org_role", create_type=False)
stage = postgresql.ENUM(
    "in_progress",
    "to_review",
    "shortlisted",
    "interviewing",
    "hired",
    "rejected",
    name="pipeline_stage",
    create_type=False,
)
difficulty = postgresql.ENUM("junior", "mid", "senior", name="difficulty", create_type=False)


def upgrade() -> None:
    org_role.create(op.get_bind(), checkfirst=True)
    stage.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "organizations",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.add_column("users", sa.Column("org_id", sa.String(36), nullable=True))
    op.add_column("users", sa.Column("org_role", org_role, nullable=True))
    op.create_index("ix_users_org_id", "users", ["org_id"])
    op.create_foreign_key(
        "fk_users_org_id", "users", "organizations", ["org_id"], ["id"], ondelete="CASCADE"
    )

    # One organization per existing recruiter, reusing the user's id for simplicity.
    op.execute(
        """
        INSERT INTO organizations (id, name, created_at)
        SELECT id, full_name || '''s team', created_at FROM users WHERE role = 'recruiter'
        """
    )
    op.execute("UPDATE users SET org_id = id, org_role = 'owner' WHERE role = 'recruiter'")

    op.add_column("assessments", sa.Column("org_id", sa.String(36), nullable=True))
    op.execute("UPDATE assessments SET org_id = owner_id")
    op.alter_column("assessments", "org_id", nullable=False)
    op.create_index("ix_assessments_org_id", "assessments", ["org_id"])
    op.create_foreign_key(
        "fk_assessments_org_id",
        "assessments",
        "organizations",
        ["org_id"],
        ["id"],
        ondelete="CASCADE",
    )

    op.add_column(
        "attempts", sa.Column("stage", stage, nullable=False, server_default="in_progress")
    )
    op.add_column(
        "attempts", sa.Column("focus_lost_count", sa.Integer, nullable=False, server_default="0")
    )
    op.add_column(
        "attempts", sa.Column("paste_count", sa.Integer, nullable=False, server_default="0")
    )
    op.execute("UPDATE attempts SET stage = 'to_review' WHERE submitted_at IS NOT NULL")
    op.create_index("ix_attempts_stage", "attempts", ["stage"])

    op.add_column(
        "answers", sa.Column("time_spent_ms", sa.Integer, nullable=False, server_default="0")
    )

    op.create_table(
        "team_invites",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "org_id",
            sa.String(36),
            sa.ForeignKey("organizations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("email", sa.String(320), nullable=False),
        sa.Column("org_role", org_role, nullable=False),
        sa.Column("token", sa.String(64), nullable=False),
        sa.Column(
            "invited_by_id",
            sa.String(36),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("accepted_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_team_invites_org_id", "team_invites", ["org_id"])
    op.create_index("ix_team_invites_token", "team_invites", ["token"], unique=True)

    op.create_table(
        "library_questions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "org_id",
            sa.String(36),
            sa.ForeignKey("organizations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "created_by_id",
            sa.String(36),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("prompt", sa.Text, nullable=False),
        sa.Column("options", sa.JSON, nullable=False),
        sa.Column("correct_index", sa.Integer, nullable=False),
        sa.Column("explanation", sa.Text, nullable=False),
        sa.Column("topic", sa.String(120), nullable=False),
        sa.Column("difficulty", difficulty, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_library_questions_org_id", "library_questions", ["org_id"])
    op.create_index("ix_library_questions_topic", "library_questions", ["topic"])

    op.create_table(
        "notes",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "attempt_id",
            sa.String(36),
            sa.ForeignKey("attempts.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "author_id",
            sa.String(36),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("body", sa.Text, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_notes_attempt_id", "notes", ["attempt_id"])


def downgrade() -> None:
    op.drop_table("notes")
    op.drop_table("library_questions")
    op.drop_table("team_invites")
    op.drop_index("ix_attempts_stage", table_name="attempts")
    op.drop_column("answers", "time_spent_ms")
    op.drop_column("attempts", "paste_count")
    op.drop_column("attempts", "focus_lost_count")
    op.drop_column("attempts", "stage")
    op.drop_constraint("fk_assessments_org_id", "assessments", type_="foreignkey")
    op.drop_index("ix_assessments_org_id", table_name="assessments")
    op.drop_column("assessments", "org_id")
    op.drop_constraint("fk_users_org_id", "users", type_="foreignkey")
    op.drop_index("ix_users_org_id", table_name="users")
    op.drop_column("users", "org_role")
    op.drop_column("users", "org_id")
    op.drop_table("organizations")
    op.execute("DROP TYPE IF EXISTS pipeline_stage")
    op.execute("DROP TYPE IF EXISTS org_role")
