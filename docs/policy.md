# M0.3 — Architectural policy matrix and enforcement boundaries

Scope: explicit provisional policies for ten cross-cutting concerns, each with an enforcement
boundary and a negative test specification. These are **proposed** architectural policies; they
fix **no** storage scale, tax rule, discount precedence, stock classification or Sage mapping.
Evidence labels follow `README.md`: **observed**, **reported**, **proposed**, **unknown**.
References: `README.md` unresolved decisions, `docs/precision.md` §5 blockers,
`docs/pricing.md` §§1–8 hypotheses, `docs/stock.md` classification gaps.

A policy is only usable once an **enforcement boundary** (where the rule is enforced) and a
**negative test** (a failing case that must be rejected) both exist. This document states both
per topic; implementation and executable tests are deferred to M1+.

## Policy matrix (ten topics)

| # | Topic | Provisional policy (proposed) | Enforcement boundary | Negative test (must fail/reject) |
|---|---|---|---|---|
| P1 | Decimal boundaries | Money and internal unit costs/prices use exact decimal arithmetic with an explicit scale and rounding mode *chosen later from measured legacy fixtures* (`docs/precision.md` §3, §5); no binary floating point in financial paths. Currency quantisation remains a proposed, unapproved assumption. | Python `Decimal` domain layer (API emits decimal strings); PostgreSQL `numeric(p,s)` columns with a documented scale; scale+mode selected only after `docs/precision.md` §5 R2/R3/R5 evidence. | Fixture using binary float (e.g. `0.1+0.2`) or implicit float coercion must raise; a value with precision exceeding the declared `numeric(p,s)` scale must round per declared mode, not silently truncate; a stored value with >6dp fraction not matching chosen scale rejects. |
| P2 | Movement ledger | Stock movements are append-only ledger rows: immutable quantity, direction, reason reference, actor, timestamp; corrections done by appending a reversing/adjusting movement, never by mutating history. Legacy controlled/catalogue-only status stays **unknown** until confirmed (`docs/stock.md`). | Inventory module owns all writes; no UPDATE/DELETE path on movement rows; DB trigger/constraint prevents mutation; every movement requires a populated reason reference. | Test attempting in-place edit or delete of a movement row must fail; movement without a reason reference must reject; a "null stock = 0" adjustment must not be emitted when control status is unknown. |
| P3 | Document snapshots | Issued documents (quote, invoice, credit note) are immutable snapshots of line, pricing, tax and totals at issue time; drafts are versioned and mutable until transition. Snapshots never recomputed from current price list on re-read. | Quotes/billing modules write immutable snapshot row on issue transition; pricing revision changes never overwrite existing snapshot; snapshot stores pricing context identifier. | Recomputing an issued snapshot after a price-list revision must produce byte-identical totals (snapshot-before/after equality test); editing an issued snapshot must reject; a snapshot missing pricing-context id must reject. |
| P4 | Lifecycle transitions | Guarded state machine per document type: quote draft→issued→expired (30-day expiry candidate, **operator-reported**, proposed only); partial delivery/partial invoice allowed; illegal transitions rejected atomically with the transition + audit in one transaction. | Document module transition service validates allowed source→target pairs; transition and audit committed in same use-case transaction; optimistic version check on source state. | Transition from issued→draft must reject; expired quote must reject issue; concurrent transition from stale version must reject with conflict; transition without an audit record must not commit. |
| P5 | Concurrency | Optimistic concurrency: each mutable aggregate carries a version; a write must supply expected version and reject stale writes. Explicit transaction ownership per use case via pooled psycopg 3 connections; no ambient/shared transaction state. | Module use-case repository asserts expected version inside the use-case transaction; conflict raises a typed conflict error; connection pool checkout is owned by the use case. | Two concurrent writers on the same draft version: second must fail conflict, not overwrite; a repository call without an owned transaction must reject; stale version write must leave prior committed state intact. |
| P6 | Command replay / idempotency | Client commands carry a deduplication/command key; replay of the same key returns the recorded outcome without side effects. External integrations replayable manually; **no implied exactly-once** external delivery (`README.md`, Sage sync unresolved). | Command handler stores command key + outcome in the same transaction as the effect; duplicate key short-circuits to stored result; integration batch stores external-id reconciliation state. | Submitting the same command key twice must not create two invoices/stock movements; replay with a mutated payload under the same key must reject mismatch; unknown duplicate external id must reconcile, not duplicate-post. |
| P7 | Atomic append-only audit | Every state-changing command appends an audit record in the same transaction as the mutation; audit rows are append-only (no UPDATE/DELETE); discount overrides record the acting user, and below-minimum overrides record manager approval credentials (operator-reported candidate). `TRANSMODS` legacy edit log (`schema_summary_anonymised.md §3`) informs this. | Audit append joined to the use-case transaction; DB constraint blocks audit mutation/deletion; override path requires actor id + manager credential reference when below floor. | Mutation committed without audit row must not persist; audit row edit/delete must fail; below-minimum override without manager credential reference must reject; override audit missing actor must reject. |
| P8 | Approval invalidation | An approval binds actor + document + pricing context. On any relevant edit to the approved document, or on pricing revision affecting applicable rules — including **newly inserted eligible rules** as well as modified references — prior approvals become stale and must be re-confirmed before issue. Candidate legacy rating semantics remain unresolved. | Pricing revision token stored with approval; revision detection includes inserts (not only reference modifications); issue transition checks approval revision token matches current applicable rule-set revision atomically. | Approve, then insert a new applicable discount rule between preview and issue: issue must reject stale approval; approve then edit a line total: approval must reject as invalid; approval with mismatched revision token must reject. |
| P9 | Durable background jobs | Jobs recorded durably with state, retry count, idempotency key and result; retries idempotent; manual Sage sync batches processed in reconciliation workflow. No job relies on in-memory-only queue for durable semantics. | Job table persisted in PostgreSQL in same transaction as the triggering command; worker claims job with lease; retry re-executes idempotently; reconciliation batch records external identifiers and unresolved rows. | Job crash mid-execution must resume without duplicate effect (re-run test keyed on idempotency key); retry with partial external response must not double-post; lease-expired duplicate claim must reject overlap; job without durable record must not run. |
| P10 | External reconciliation | Sage 50 / SMTP-IMAP / CSV price-list ingestion produce manually reconcilable batches: invoices/credit notes daily sync candidate, occasional stock sync candidate (operator-reported); unmatched external records recorded and reconciled, never silently dropped or auto-assumed. Supplier CSV layout change handled by agent-in-the-loop detection + rejected/flagged rows (`README.md` unresolved). | Integration module stores batch + per-record reconciliation state; unmatched count visible; layout-detection rejects/marks changed headers; no implied external exactly-once. | Daily sync batch with unmatched/unknown external id must record reconciliation gap, not auto-post; changed CSV header layout must flag ingestion rather than ingest misaligned columns; duplicate external invoice number must reject duplicate posting against reconciliation state. |

All ten topics have a **provisional policy** flagged as **proposed**; several depend on **unknown**
legacy evidence and therefore on deferred discovery requests — none is finalised here.

## Decision record (D-POL-001)

- **Decision**: Adopt explicit, testable architectural policies for the ten listed topics; enforce
  each at a named boundary with a mandatory negative test. Policies are provisional and do not
  select scale, tax rule, precedence, stock classification, mappings or cadence.
- **Context**: `README.md` unresolved decisions; `docs/precision.md` §5 blockers; `docs/pricing.md`
  hypotheses; `docs/stock.md` classification gaps. Legacy semantics (`schema_summary_anonymised.md`
  §3 reported `EXVAT = CALCULATED_PRICE`, `DISCRATE` non-reconciling, `MINIMUM_SALE_PRICE` 100%
  null) are descriptions, not proof.
- **Consequences**: implementation must not treat binary float as financial precision; movers
  append-only; snapshots immutable; transitions guarded; conflicts surfaced not overwritten;
  replay deduped; audit atomic and append-only; approvals invalidated on rule-set revision
  including inserts; jobs durable and retryable; integrations reconciled manually without
  exactly-once assumption.
- **Provisional flags**: currency quantisation 2dp assumption, six-decimal unit cost/price proposal
  (`docs/precision.md` §3), 30-day quote expiry candidate, partial delivery/invoice allowed,
  daily invoice/credit-note and occasional stock sync candidates, manager credential for below-min
  override — all **operator-reported/proposed**, awaiting evidence.
- **Status**: proposed (M0 design); no storage scale, tax rule, precedence, stock classification,
  Sage mapping or cadence selected. Requires measured legacy fixtures (`docs/precision.md` §5
  R1–R5), matched pricing tuples (`docs/pricing.md`), and stock aggregate responses (`docs/stock.md`
  Q1–Q7) before finalisation.

## Open gaps carried into M1

- Legacy numeric precision, scale and rounding mode: `docs/precision.md` §5 R1–R5.
- Pricing precedence, active minimum semantics, rating semantics, actor attribution:
  `docs/pricing.md` §§1–8 and supplements.
- Stock-controlled vs catalogue-only and null-vs-zero: `docs/stock.md` Q1–Q7.
- Sage 50 integration route/mappings/cadence, CSV layout-change handling, VAT-exempt ticket rules:
  `README.md` unresolved decisions.
- Actual per-topic enforcement code and negative tests: deferred to M1+; Node 24 metadata checks
  validate only contract/projection, not this prose. Python/pytest and isolated PostgreSQL 18
  evidence remain mandatory for production-stack acceptance.

## Verification boundary

Node 24 built-in metadata tests (`test/concept.test.mjs`) validate the knowledge record contract,
requirement key acceptance and deterministic projection only; they do not verify the policy
matrix, enforcement boundaries or negative tests. A zero-test result is not coverage evidence;
Forge output is authoritative.
