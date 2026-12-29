"""Serves the built frontend, so the whole application runs on one address."""

import mimetypes
from pathlib import Path, PurePath

from starlette.exceptions import HTTPException
from starlette.responses import Response
from starlette.staticfiles import StaticFiles
from starlette.types import Scope

# Windows can be set up to call .js files plain text, which browsers refuse to run.
mimetypes.add_type("text/javascript", ".js")

# Below these, a missing file is an error rather than a page in the frontend.
_NOT_PAGES = {"api", "assets"}


def is_built(folder: Path) -> bool:
    return (folder / "index.html").is_file()


class Frontend(StaticFiles):
    """The frontend's files, with index.html for every other address.

    Pages such as /dashboards/3 exist only in the frontend, which reads the
    address and shows the right one once index.html has loaded.
    """

    def __init__(self, folder: Path) -> None:
        super().__init__(directory=folder)

    async def get_response(self, path: str, scope: Scope) -> Response:
        top = next(iter(PurePath(path).parts), "")
        try:
            response = await super().get_response(path, scope)
        except HTTPException as error:
            if error.status_code != 404 or top in _NOT_PAGES:
                raise
            response = await super().get_response("index.html", scope)
        # Files in assets/ get a new name when their content changes. The rest
        # must be checked every time, or a new build would not show up.
        response.headers["Cache-Control"] = (
            "public, max-age=31536000, immutable" if top == "assets" else "no-cache"
        )
        return response
