"""Starts the application: `python -m datalavista`."""

import uvicorn

from datalavista.config import Settings
from datalavista.main import create_app


def main() -> None:
    settings = Settings()
    # Only reachable from this computer, as there is no login.
    uvicorn.run(create_app(settings), host="127.0.0.1", port=settings.port)


if __name__ == "__main__":
    main()
