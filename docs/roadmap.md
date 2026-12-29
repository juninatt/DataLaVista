# Roadmap

Work is planned as [Semantic Versioning](https://semver.org/) releases. Each
release is small enough to be tested and verified on its own. What has
actually shipped is recorded in [CHANGELOG.md](../CHANGELOG.md).

From 1.0.0 on, changes that break the API, the settings or `sources.yaml` only
come with a new major version.

| Version | Scope | Verified by |
|---------|-------|-------------|
| 0.1.0 ✅ | Backend skeleton: FastAPI, health check, test and quality tooling | Tests, lint and type checks |
| 0.2.0 ✅ | Dataset model (columns, types, rows) and JSON reader with column type detection | Unit tests against sample files |
| 0.3.0 ✅ | Source configuration: load and validate `sources.yaml`, with optional per-column type overrides | Tests for valid and invalid configuration |
| 0.4.0 ✅ | API: list sources, fetch a dataset by id | API tests, manual check via `/docs` |
| 0.5.0 ✅ | CI with GitHub Actions; SQLite reader behind the same reader interface | Existing API tests pass with a SQLite source |
| 0.6.0 ✅ | Frontend skeleton: dataset list and table view, frontend CI | Vitest, manual check in the browser |
| 0.7.0 ✅ | Charts (line, bar, scatter) with selectable axis columns and grouping | Vitest, manual check in the browser |
| 0.8.0 ✅ | Theming and dark mode: dark design tokens, a theme switch, following the system setting by default | Vitest, manual check in the browser |
| 0.9.0 ✅ | Dashboards: stored in the backend, with an API and a UI to save and show sets of charts and tables | API tests, Vitest, manual check in the browser |
| 0.10.0 ✅ | Rename the project to DataLaVista | Tests, CI and a manual check in the browser |
| 0.11.0 ✅ | CSV reader, with configurable delimiter and decimal sign | Tests, manual check in the browser |
| 0.12.0 ✅ | Start with one command: the backend serves the built frontend, and the API moves to `/api` | API tests, manual check in the browser |
| 1.0.0 ✅ | First complete release for local use | Clean install by following the README; full flow from source file to dashboard for every format |

## Planned, not yet scheduled

- **End-to-end tests with Playwright** – first after 1.0.0: the main flows
  tested in a real browser against the running application.
- **Parquet** or similar, only if data volumes require it.
- **PostgreSQL reader** (after 1.0.0, if still wanted): read a table or a
  query from a PostgreSQL database through a read-only database role, so
  producers that already store their data in Postgres need no export step.
- **Filtering and aggregation** in the API.
- **Docker** images for backend and frontend.
- **Cloud deployment** with Postgres and authentication.
