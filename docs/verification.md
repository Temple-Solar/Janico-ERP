# Verification readiness contract

Status: proposed M0 readiness policy. Discovery inputs, redacted schema aggregates and proposed cases do not approve M1, financial scales, tax rules, pricing precedence, stock classification or Sage mappings.

## Current verified boundary

The configured Forge verification environment is an offline Node 24 container running repository metadata and fixture-structure checks only.

- `test/concept.test.mjs` uses Node built-ins (`node:test`, `node:assert`, `node:fs`) and the metadata validator/projection in `tools/concept.mjs`.
- The current evidence verifies concept-record shape, malformed ID rejection, deterministic ordering, requirement links and absence of customer nodes.
- It does not execute Python, pytest, PostgreSQL, migrations, transactions, browser code, FastAPI contracts or financial calculations.
- A zero-test result, an empty test directory, a skipped database suite or a runner that cannot execute the relevant language is not coverage evidence.
- Node checks must not become a parallel JavaScript oracle for financial business logic. Python owns Decimal-based financial calculation and API decimal strings; Node checks structure and projection metadata only.

## Required operator-enabled probes

The following probes are mandatory before production-stack acceptance and before M1 approval. They must be operator-enabled, isolated and recorded as artifacts. Until they execute with nonzero test counts, this document claims readiness barriers, not passing stack capability.

### Python and pytest probe

Required evidence:

- Operator-enabled Python interpreter and pytest invocation capable of importing the project's Python package and test suite.
- Nonzero collected/passed pytest tests, exit status zero, and a saved report identifying test names, counts and skipped/xfailed cases.
- At least one failure-path assertion proving malformed inputs or unavailable dependencies are reported rather than silently treated as success.
- Explicit separation between Python tests and Node metadata tests; the Node runner cannot satisfy this probe.

Pass artifact: pytest output/report plus command identity, interpreter version, package version, exit code and a nonzero passed-test count. A collection error, import error due to missing package configuration, or "0 collected" is not a pass.

### Isolated PostgreSQL 18 probe

Required evidence:

- Operator-enabled disposable PostgreSQL 18 instance or database isolated from shared/system data, using a dedicated test schema or ephemeral container.
- Tracked migration application from an empty database, repeated/rollback checks where supported, and migration-history assertions.
- Tests for explicit transaction ownership, pooled psycopg 3 access, optimistic conflict behavior, command deduplication/idempotency, append-only audit requirements and approval invalidation on relevant edits/rule-set revision including inserts.
- Nonzero database-backed tests with assertions on persisted rows; connection errors and skipped DB tests are failures, not passes.
- Isolation evidence: unique database/schema name, no production credentials, teardown/cleanup and no dependence on another engineer's local state.

Pass artifact: database runner log, migration revision output, nonzero passed-test count, exit code and teardown result. "Database unavailable" or "test skipped" is not a stack pass.

### Browser and API integration probe

Required evidence:

- Operator-enabled browser probe against the running React TypeScript application and versioned FastAPI contracts, not only static bundle inspection.
- At least one end-to-end quotation slice flow through authenticated capability checks, API requests and rendered UI state.
- Nonzero browser assertions covering responsive layout and working API integration, with saved browser log/screenshot/trace artifacts.
- No financial calculation re-implemented in JavaScript to satisfy the probe; the browser consumes API decimal strings and displays results supplied by Python.

Pass artifact: browser-runner log, scenario names, nonzero assertion count, exit code and artifact paths. A static build, type-check only, or unavailable browser runner is not a browser pass.

## Failure classification and stop gates

Classify failures before repair:

- **Code failure**: assertion, validation, migration or contract test fails on correct operator-enabled environment.
- **Infrastructure failure**: Python/pytest unavailable, PostgreSQL 18 unreachable or invalid, browser/runtime unavailable, container image missing or network/offline boundary blocks a required dependency. This is not evidence of passing code.
- **Environment/configuration failure**: wrong interpreter, missing package configuration, database credentials, migration configuration or runner permissions.
- **Evidence failure**: zero tests collected, skipped required suite, missing artifact, nonzero exit code masked, or test result claimed without runner output.

Stop gates:

1. Do not claim production-stack verification from Node 24 metadata checks alone.
2. Do not approve M1 until Python/pytest, isolated PostgreSQL 18 and browser/API probes produce nonzero passing evidence artifacts.
3. Stop and escalate if a required runner cannot be enabled, the isolated database cannot be provisioned, or a probe cannot execute. Do not convert unavailable capability into a pass.
4. Any infrastructure failure must be recorded separately from assertion failures; repair must not be attempted as if it were a code defect until capability is confirmed.
5. No environment, permission, deployment or isolation changes are authorized by this document; operator intervention enables the probes.

## Bounded local-engineer repair handoff

Local engineers receive small, digestible briefs and bounded verification feedback.

- Maximum handoff budget: 32 turns including implementation and repair attempts.
- Diagnostics returned to an engineer must be narrow: failing test name, assertion, file/line, exit code, runner category and the minimal reproducer. Do not dump unrelated logs, credentials or full database contents.
- Repair attempts are capped: at most three bounded attempts for the same classified failure. After the cap, or on repeated infrastructure/environment failure, stop and escalate with the failure classification and missing capability.
- Engineers may create only assigned files/tests. They must not run shell commands, Docker Compose, services or deployments; Forge runs configured verification on submission.
- Architects review cross-slice cohesion and accept evidence artifacts; workers do not claim stack capability from absent runners or skipped suites.

## Knowledge record and unresolved decisions

The decision record at `knowledge/verify.json` links to `core` and declares requirement keys `verification`, `nojs`, and `local` (all accepted by `tools/concept.mjs`).

Still unresolved: final pricing precision and rounding, discount precedence and minimum-price semantics, VAT-exempt handling, stock-controlled versus catalogue-only classification, Sage 50 sync/mapping route and actual legacy workflow fixtures. These require representative golden examples or operator confirmation and must not be inferred from schema identifiers or aggregate statistics.
