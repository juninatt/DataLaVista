"""Database tables. Changing them requires a new migration (see README)."""

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import JSON, DateTime, ForeignKey, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


def _now() -> datetime:
    return datetime.now(UTC)


class DashboardRow(Base):
    __tablename__ = "dashboards"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, onupdate=_now
    )
    panels: Mapped[list["PanelRow"]] = relationship(
        order_by="PanelRow.position",
        cascade="all, delete-orphan",
    )


class PanelRow(Base):
    __tablename__ = "panels"

    id: Mapped[int] = mapped_column(primary_key=True)
    dashboard_id: Mapped[int] = mapped_column(
        ForeignKey("dashboards.id", ondelete="CASCADE"), index=True
    )
    position: Mapped[int]
    source_id: Mapped[str] = mapped_column(String(200))
    view: Mapped[str] = mapped_column(String(20))
    title: Mapped[str | None] = mapped_column(String(200))
    width: Mapped[str] = mapped_column(String(20))
    # Chart settings belong to the frontend and change shape over time, so
    # they are stored as JSON rather than as columns.
    chart: Mapped[dict[str, Any] | None] = mapped_column(JSON)
