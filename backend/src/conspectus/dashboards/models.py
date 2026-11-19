"""What a dashboard is, as stored and as exchanged over the API."""

from datetime import UTC, datetime
from typing import Annotated, Any, Literal, Self

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)

Name = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)
]

MAX_PANELS = 50


def _as_utc(moment: datetime) -> datetime:
    # Stored in UTC, but SQLite drops the time zone; put it back.
    return moment if moment.tzinfo is not None else moment.replace(tzinfo=UTC)


Timestamp = Annotated[datetime, AfterValidator(_as_utc)]


# Fields with defaults are optional when sent, but always present in
# responses; this makes the API schema (and the generated frontend types)
# say so.
STRICT = ConfigDict(extra="forbid", json_schema_serialization_defaults_required=True)


class Panel(BaseModel):
    """One table or chart of a source."""

    model_config = STRICT

    source_id: str = Field(min_length=1, max_length=200)
    view: Literal["table", "chart"]
    title: Name | None = None
    width: Literal["half", "full"] = "full"
    # Chart settings as the frontend keeps them (type, x, y, group). Their
    # shape belongs to the frontend, which also tolerates outdated settings.
    chart: dict[str, Any] | None = None

    @model_validator(mode="after")
    def _chart_only_for_charts(self) -> Self:
        if self.view == "table":
            self.chart = None
        return self


class DashboardInput(BaseModel):
    """A dashboard as sent when creating or replacing it."""

    model_config = STRICT

    name: Name
    panels: list[Panel] = Field(default_factory=list, max_length=MAX_PANELS)


class Dashboard(DashboardInput):
    id: int
    created_at: Timestamp
    updated_at: Timestamp


class DashboardSummary(BaseModel):
    id: int
    name: str
    panel_count: int
    updated_at: Timestamp
