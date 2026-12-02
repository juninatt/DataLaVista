"""Reading and writing dashboards in the database."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session, sessionmaker

from datalavista.dashboards.models import (
    Dashboard,
    DashboardInput,
    DashboardSummary,
    Panel,
)
from datalavista.db import DashboardRow, PanelRow


class DashboardNotFound(LookupError):
    def __init__(self, dashboard_id: int) -> None:
        super().__init__(dashboard_id)
        self.dashboard_id = dashboard_id


class DashboardStore:
    """Dashboards are saved as a whole: replacing one replaces all its panels."""

    def __init__(self, sessions: sessionmaker[Session]) -> None:
        self._sessions = sessions

    def summaries(self) -> list[DashboardSummary]:
        panel_count = (
            select(func.count(PanelRow.id))
            .where(PanelRow.dashboard_id == DashboardRow.id)
            .scalar_subquery()
        )
        query = select(DashboardRow, panel_count).order_by(DashboardRow.name)
        with self._sessions() as session:
            return [
                DashboardSummary(
                    id=row.id,
                    name=row.name,
                    panel_count=count,
                    updated_at=row.updated_at,
                )
                for row, count in session.execute(query)
            ]

    def get(self, dashboard_id: int) -> Dashboard:
        with self._sessions() as session:
            return _to_dashboard(self._row(session, dashboard_id))

    def create(self, data: DashboardInput) -> Dashboard:
        with self._sessions() as session:
            row = DashboardRow(name=data.name, panels=_to_rows(data.panels))
            session.add(row)
            session.commit()
            return _to_dashboard(row)

    def replace(self, dashboard_id: int, data: DashboardInput) -> Dashboard:
        with self._sessions() as session:
            row = self._row(session, dashboard_id)
            row.name = data.name
            # Replacing the list deletes the old panels (delete-orphan).
            row.panels = _to_rows(data.panels)
            session.commit()
            return _to_dashboard(row)

    def delete(self, dashboard_id: int) -> None:
        with self._sessions() as session:
            session.delete(self._row(session, dashboard_id))
            session.commit()

    @staticmethod
    def _row(session: Session, dashboard_id: int) -> DashboardRow:
        row = session.get(DashboardRow, dashboard_id)
        if row is None:
            raise DashboardNotFound(dashboard_id)
        return row


def _to_rows(panels: list[Panel]) -> list[PanelRow]:
    return [
        PanelRow(position=position, **panel.model_dump())
        for position, panel in enumerate(panels)
    ]


def _to_dashboard(row: DashboardRow) -> Dashboard:
    # Validated on the way out too, so a bad row fails loudly here rather
    # than as a malformed API response.
    return Dashboard.model_validate(row, from_attributes=True)
