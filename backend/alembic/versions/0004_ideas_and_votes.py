"""Ideas and votes: the idea board and its one-vote-per-user rule.

Revision ID: 0004
Revises: 0003
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "ideas",
        sa.Column("id", sa.String(36), primary_key=True, nullable=False),
        sa.Column("author_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("title", sa.String(100), nullable=False),
        sa.Column("description", sa.String(500), nullable=False),
        sa.Column("vote_count", sa.Integer, nullable=False, server_default="0"),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.CheckConstraint("vote_count >= 0", name="ck_ideas_vote_count_not_negative"),
    )
    op.create_index("ix_ideas_author_id", "ideas", ["author_id"])
    op.create_index(
        "ix_ideas_ranking",
        "ideas",
        [sa.text("vote_count DESC"), sa.text("created_at DESC"), sa.text("id DESC")],
    )
    op.create_table(
        "votes",
        sa.Column("id", sa.String(36), primary_key=True, nullable=False),
        sa.Column(
            "user_id",
            sa.String(36),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "idea_id",
            sa.String(36),
            sa.ForeignKey("ideas.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.UniqueConstraint("user_id", "idea_id", name="uq_votes_user_idea"),
    )
    op.create_index("ix_votes_idea_id", "votes", ["idea_id"])


def downgrade() -> None:
    op.drop_index("ix_votes_idea_id", table_name="votes")
    op.drop_table("votes")
    op.drop_index("ix_ideas_ranking", table_name="ideas")
    op.drop_index("ix_ideas_author_id", table_name="ideas")
    op.drop_table("ideas")
