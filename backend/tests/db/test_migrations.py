from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import inspect, select

from datalavista.db import (
    Base,
    DashboardRow,
    PanelRow,
    create_session_factory,
    upgrade_database,
)
from datalavista.db.database import create_engine_for


def test_creates_the_tables(isolated_database: str) -> None:
    upgrade_database(isolated_database)

    tables = inspect(create_engine_for(isolated_database)).get_table_names()
    assert {"dashboards", "panels", "alembic_version"} <= set(tables)


def test_migrations_match_the_models(isolated_database: str) -> None:
    # Fails when a model changes without a migration to go with it.
    upgrade_database(isolated_database)

    with create_engine_for(isolated_database).connect() as connection:
        differences = compare_metadata(
            MigrationContext.configure(connection), Base.metadata
        )

    assert differences == []


def test_upgrading_twice_is_harmless(isolated_database: str) -> None:
    upgrade_database(isolated_database)
    upgrade_database(isolated_database)


def test_deleting_a_dashboard_deletes_its_panels(isolated_database: str) -> None:
    upgrade_database(isolated_database)
    sessions = create_session_factory(isolated_database)
    with sessions() as session:
        dashboard = DashboardRow(
            name="Overview",
            panels=[PanelRow(position=0, source_id="a", view="table", width="full")],
        )
        session.add(dashboard)
        session.commit()

        session.delete(dashboard)
        session.commit()

        assert session.scalars(select(PanelRow)).all() == []
