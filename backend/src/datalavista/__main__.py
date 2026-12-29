"""Starts the application: `python -m datalavista`."""

import sys

import uvicorn

from datalavista.config import ConfigError, Settings
from datalavista.main import create_app, read_configuration


def main() -> None:
    settings = Settings()
    try:
        read_configuration(settings)
    except ConfigError as error:
        # Checked before starting, to show the message without a traceback.
        sys.exit(f"DataLaVista could not start.\n{error}")
    # Only reachable from this computer, as there is no login.
    uvicorn.run(create_app(settings), host="127.0.0.1", port=settings.port)


if __name__ == "__main__":
    main()
