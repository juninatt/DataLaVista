"""Alembic environment: runs migrations against the configured database."""

from alembic import context

from datalavista.config import Settings
from datalavista.db.database import create_engine_for
from datalavista.db.models import Base

config = context.config
# Set by upgrade_database; from the command line, use the app's settings.
url = config.get_main_option("sqlalchemy.url") or Settings().database_url

with create_engine_for(url).connect() as connection:
    context.configure(
        connection=connection,
        target_metadata=Base.metadata,
        # SQLite cannot alter most columns in place; batch mode recreates
        # tables instead, so future migrations work there too.
        render_as_batch=True,
    )
    with context.begin_transaction():
        context.run_migrations()
