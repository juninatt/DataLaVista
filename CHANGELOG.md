# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.0] – 2026-12-29

The first complete release for local use.

### Added
- Screenshots and a feature overview in the README.
- JSON files that start with a byte order mark, as some Windows tools write
  them, can be read.

### Changed
- A missing or invalid `sources.yaml` gives a short message at startup instead
  of a long error trace.

### Security
- Updated Vite, parse5, dnspython and OpenTelemetry to versions without known
  vulnerabilities.

## [0.12.0] – 2026-12-29

### Added
- One command starts the whole application: `uv run python -m datalavista`
  serves the built frontend and the API on <http://localhost:8000>.
- `DATALAVISTA_PORT` and `DATALAVISTA_FRONTEND` settings for the port and the
  location of the built frontend.

### Changed
- **Breaking:** all API endpoints are now under `/api`, e.g. `/api/sources`
  instead of `/sources`. The API documentation moved to `/api/docs`.

## [0.11.0] – 2026-12-29

### Added
- CSV sources, with a configurable `delimiter` and `decimal` sign. Numbers
  with leading zeros and long ids are kept as text.
- Example CSV source with rainfall per station and day.

### Fixed
- JSON files that are not UTF-8 encoded give a clear error instead of an
  internal server error.
- Saving a dashboard no longer loads it again from the server.

## [0.10.0] – 2026-12-03

### Changed
- The project is renamed DataLaVista. Settings are read from `DATALAVISTA_*`
  environment variables instead of `CONSPECTUS_*`, and the default database
  file is `data/datalavista.db`. Rename an existing `conspectus.db` to keep
  its dashboards.

## [0.9.0] – 2026-12-02

### Added
- Dashboards: named sets of tables and charts, with half- or full-width
  panels.
- **Add to dashboard** on dataset pages saves the current table or chart,
  including its chart settings, to a new or existing dashboard.
- Editing dashboards: rename, change panel titles and widths, reorder and
  remove panels, and delete dashboards after confirmation.
- API endpoints to list, create, read, replace and delete dashboards.
- A local database for Conspectus' own data, with migrations that run at
  startup. Its location is set with `CONSPECTUS_DATABASE_URL`.
- Navigation between sources and dashboards.

### Changed
- Tables start at 10 rows per page in dashboard panels; 10 is also offered
  on dataset pages.
- Chart grid lines on the x axis follow the theme.

## [0.8.0] – 2026-11-06

### Added
- Dark theme, with a switch between light, dark and following the system.
- The chosen theme is remembered and applied before the page renders, so
  there is no white flash.
- Charts switch to a dark palette of the same hues when the theme changes.
- A test that checks text contrast against WCAG AA in both themes.

### Changed
- Chart tooltips and line markers follow the theme colors.

## [0.7.0] – 2026-11-04

### Added
- Chart view for every dataset: line, bar and scatter charts with
  selectable x and y columns and optional grouping into series.
- Choices limited to what fits each column type, and a useful default
  chart, grouped automatically when x values repeat.
- Chart settings in the URL, so charts can be bookmarked and shared.
- Tooltips, a legend and zoom; the zoom is kept when changing chart type.
- A fixed, color-vision-checked palette for chart series.

### Changed
- Commit scopes now name feature areas instead of backend and frontend.
- The roadmap splits theming and dark mode (0.8.0) from dashboards (0.9.0).

## [0.6.0] – 2026-11-02

### Added
- Web frontend: a list of all sources and a table view per dataset, with
  sorting, paging and clear messages for missing or unreadable sources.
- API types for the frontend generated from the backend's OpenAPI schema.
- Frontend CI: lint, formatting, type checks, tests and build, plus checks
  that the API types are current and the versions match.

## [0.5.0] – 2026-11-02

### Added
- Continuous integration: tests, lint, formatting and type checks run on
  GitHub Actions for every push to `main` and every pull request that
  touches the backend.
- SQLite sources: read a whole table or the result of a query. Databases
  are opened read-only.
- Declared SQLite column types for booleans, dates and date-times are used
  when the values fit them.
- A column explicitly typed `boolean` accepts 0 and 1.
- Example SQLite database with a table source and a query source.

### Changed
- Cached datasets are refreshed when any file their reader depends on
  changes, so updates to SQLite databases in WAL mode are picked up.

## [0.4.0] – 2026-11-02

### Added
- `GET /sources` lists all configured sources.
- `GET /datasets/{id}` returns the columns and rows of a source, with
  optional paging through `limit` and `offset`.
- Clear API errors: 404 for unknown sources, 422 for sources that cannot be
  read.
- Datasets are cached and re-read only when their file changes.

### Changed
- The source configuration is loaded at startup; the application does not
  start if it is missing or invalid.

## [0.3.0] – 2026-11-02

### Added
- Source configuration in `sources.yaml`, validated with clear errors per
  source and field. Source ids are derived from source names.
- Per-column type overrides; values that do not fit are reported by row.
- `CONSPECTUS_SOURCES` setting to load the configuration from another path.
- Example configuration with sample data.

## [0.2.0] – 2026-11-02

### Added
- Dataset model: typed, nullable columns and rows that are checked to match
  them.
- JSON reader for tabular JSON, with column type inference for strings,
  integers, numbers, booleans, ISO 8601 dates and date-times.
- Clear errors for unreadable files, malformed JSON and nested values.
- Changelog and versioned roadmap in `docs/roadmap.md`.
- README sections on supported data formats and development conventions.

### Changed
- The application version is read from the package metadata, so it is
  defined in one place only.

## [0.1.0] – 2026-10-28

### Added
- Backend service with a health check endpoint and interactive API docs.
- Tooling for tests, linting, formatting and strict type checking.
- README, decision log and MIT license.

[Unreleased]: https://github.com/juninatt/DataLaVista/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/juninatt/DataLaVista/compare/v0.12.0...v1.0.0
[0.12.0]: https://github.com/juninatt/DataLaVista/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/juninatt/DataLaVista/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/juninatt/DataLaVista/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/juninatt/DataLaVista/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/juninatt/DataLaVista/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/juninatt/DataLaVista/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/juninatt/DataLaVista/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/juninatt/DataLaVista/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/juninatt/DataLaVista/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/juninatt/DataLaVista/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/juninatt/DataLaVista/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/juninatt/DataLaVista/releases/tag/v0.1.0
