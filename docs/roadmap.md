# Production Development Roadmap (M0–M6)

Status: revised canonical M0–M6 gated delivery roadmap for architect and operator review. **No implementation is authorised until its predecessor gate is passed.** This plan fixes no unverified storage scale, tax rule, discount precedence, stock classification, Sage route/mapping or delivery date. Evidence labels follow `README.md`: **observed**, **reported**, **proposed**, **unknown** / Missing evidence. Verification boundaries and stop gates are owned by `docs/verification.md`; cross-cutting architectural policies are owned by `docs/policy.md`; the canonical walkthrough evidence register is owned by `docs/walkthrough-register.md`.

## Architecture and Operating Rules

- **Stack:** Linux LAN modular monolith — Python 3.13, FastAPI, Pydantic 2, `psycopg 3` (sync, pooled, explicit transaction ownership), PostgreSQL 18, React + TypeScript (Vite), and optional engineering-only Neo4j Community (rebuilt from `knowledge/*.json`, never in request path, never authoritative).
- **No JS financial business logic:** Python `Decimal` owns all financial arithmetic; API transmits decimal strings; PostgreSQL stores confirmed `numeric(p,s)` scales.
- **Local DeepSeek engineering discipline:** Every implementation task owns only its listed files, stays within a 32-turn budget, maintains its `knowledge/<id>.json` concept record, and receives bounded verification feedback from Forge. Reviewers check cross-slice cohesion and evidence before promotion.
- **Verification rule:** Node 24 metadata checks (`node --test test/*.test.mjs`) verify concept contracts and projections only and **never** substitute for Python/`pytest`, isolated PostgreSQL 18, or browser/API evidence. Unavailable infrastructure, skipped suites, or zero-test runs are failures, never passes.
- **April target:** Year-end (April) is an operational target, not a delivery-date promise. Cutover requires M6 migration rehearsal, tested restore, parallel reconciliation, and operator sign-off.

## Canonical Walkthrough Register and Gate Mapping

`docs/walkthrough-register.md` (mirrored by `knowledge/walkthrough-register.json`) tracks redacted walkthrough requests W01–W10 one-to-one with `docs/flows.md`.

- **Register completeness** (all ten rows satisfy the register-row criterion: either **Observed** with traceable role, inputs, steps, exceptions, handoffs, outputs and confirmation, or **Missing** with request, responsible role, earliest blocked milestone, affected decision and flagged gates) is an M0 discovery artifact — it does **not** constitute receipt of real evidence.
- **Evidenced resolution** is required before acceptance of each row's earliest blocked milestone. Currently all ten rows (W01–W10) are **Missing**:
  - **M1 foundations** — flagged affected by W01–W03 (lifecycle, audit/capability, approval-binding contracts must remain flag-recorded until M2 closes them).
  - **M2 quotes/pricing** — earliest blocks: **W01, W02, W03**; flagged affected: W04, W06.
  - **M3 orders/purchasing** — earliest block: **W04**; flagged affected: W05, W07, W09.
  - **M4 inventory/fulfilment/billing** — earliest blocks: **W05, W06, W08, W10**; flagged affected: W04.
  - **M5 Sage/feeds** — earliest blocks: **W07 (CSV/IMAP feeds), W09 (Sage route & reconciliation)**; flagged affected: W01, W04, W05, W06, W08, W10. *(Sage route — manual operator-clicked CSV batch vs ODBC — remains an explicit open discovery gate.)*
  - **M6 migration/cutover** — requires all M1–M5 gates resolved plus W08, W09, W10 migration/reconciliation verification.

---

## Milestone Plan (M0–M6)

### M0 — Discovery Foundation & M0-Close Verification Gate
- **Predecessor:** `schema_summary_anonymised.md` (§§1–7), concept catalogue starter (`tools/concept.mjs`, `tools/project.mjs`).
- **Completed in M0.1–M0.4:** Versioned `knowledge/*.json` catalogue, deterministic parameterized Cypher projection, ten-topic provisional policy matrix (`docs/policy.md`), verification contract (`docs/verification.md`), walkthrough register (`docs/walkthrough-register.md`), initial workflow/stock/Sage/pricing maps.
- **Remaining M0-Close tasks (small DeepSeek / operator slices):**
  - **M0.5 Repair M0 test & doc drift:** Fix `docs/m0-business.md` stray backtick so `node --test test/*.test.mjs` passes 100%, align `README.md` / `docs/*.md` / `knowledge/*.json` with full 14 requirement keys and implemented `project(records)`, and adopt this canonical M0–M6 roadmap.
  - **M0.6 Full-schema discovery repair (§§4–7):** Correct `docs/numeric-inventory.md`, `docs/precision.md`, `docs/pricing.md`, `docs/pricing-bindings.md`, `docs/pricing-boundaries.md`, `docs/legacy.md`, and `fixtures/pricing.json` to target the **actually populated** legacy tables (`PRICELISTDETAILS.MIN_PRICE`, `STOCK_CAT_DISC`, `STOCKITEMDISCOUNTS`, `S_CAT_SPECIAL_DISCOUNTS`, `SPECIAL_STOCK_DISCOUNTS`, `PROC_CAT_DISC`, `PRICELISTDETAILS.*DISCSET`, `TADATA.INVOICE`/`INVOICEDETAILS`/`USERS`/`TRANSCONTROL`) and retire probes against 0-row tables (`DISCOUNT_MAPPINGS`, `SPECIAL_RATES`, `PROCITEMDISCOUNTS`, `GLASSOPS`, `SUBCATFILTERS`, `PROCINVITEM`, `STOCK_AUDIT`, `SUPPLIER_ORDER`).
  - **M0.7 Read-only Firebird profiling script (operator-run):** Small read-only Python script run locally by the operator against copies of `TADATA.FDB` and `STOCKDB.FDB` to emit redacted numeric histograms, `QTY_IN_STOCK` null/0/>0 counts, cross-file `COALESCE(MAN_CODE, STOCKCODE)` coverage, and matched golden pricing tuples populating `fixtures/pricing.json`.
  - **M0.8 Initial business decisions:** Operator answers W01–W03 (for M2) and supplies Sage 50 Accounts UK edition/build screenshot (keeping manual batch vs ODBC open until evaluated).
  - **M0.9 Real Python & PostgreSQL 18 verification harness:** `pyproject.toml` (Python 3.13, FastAPI, Pydantic 2, `psycopg[binary,pool]` 3, `pytest`), isolated Docker PostgreSQL 18 test service, ordered SQL migration runner (`erp/db/migrations/`), and nonzero `pytest` migration + rollback tests.
- **Acceptance criteria:** Nonzero Node catalogue tests pass (0 failures); nonzero `pytest` suite passes against isolated PostgreSQL 18 with real migration and rollback evidence; repaired schema discovery and verified golden pricing fixtures reviewed; storage scales (including evaluating 6dp internal unit costs/prices vs 4dp) and rounding mode decided from measured data.
- **Stop gate:** No M1 implementation authorised until M0-Close passes Python/PG18 probes and explicit operator approval is recorded.

---

### M1 — Secure Database-Backed Browser Foundation & Common Policies
- **Predecessor:** M0-Close accepted; operator-enabled Python/`pytest`, isolated PostgreSQL 18, and browser harness.
- **Small task slices:**
  - **M1.1 Core DB & migration layer (`erp/db/`):** Pooled `psycopg 3` sync connections, explicit per-command transaction context manager, tracked versioned SQL migrations, optimistic concurrency helper (`expected_version` → HTTP `409`).
  - **M1.2 Financial & domain primitives (`erp/common/`):** Python `Decimal` domain helpers rejecting floats, invalid scales and overflow; confirmed rounding/quantisation policy; decimal-string JSON serializers; UTC instants vs `Europe/London` business dates; standard error envelope (`401`/`403`/`409`/`422`).
  - **M1.3 Auth, sessions & capability RBAC (`erp/auth/`):** Argon2id password hashing, server-side sessions with `Secure; HttpOnly; SameSite=Strict` cookies, CSRF protection, deny-by-default **capability-based permissions** assigned to `admin`, `manager`, and `staff` (no hard-coded role checks, no client actor IDs), plus distinct-manager re-authentication primitive for sensitive overrides.
  - **M1.4 Atomic append-only audit & idempotency (`erp/audit/`, `erp/common/idempotency.py`):** DB-enforced append-only `audit_events` (blocking UPDATE/DELETE, written atomically with mutations, never storing credentials) and `(actor_id, operation, idempotency_key)` command deduplication with request-digest conflict detection (`409`).
  - **M1.5 React + TypeScript + Vite shell (`web/`):** Same-origin `/api/v1` client, responsive design system, login/logout, capability-gated routes, decimal-string display (zero JS financial math), and Playwright browser test harness.
  - **M1.6 Neo4j Community sync tool:** CLI loader applying `tools/project.mjs` parameterized Cypher to engineering-only Neo4j Community (never in request path, regenerable from `knowledge/*.json`).
  - **M1.7 LAN TLS, PQ-readiness & backup/restore rehearsal:** Reverse-proxy LAN TLS configuration evaluating maintained hybrid PQ TLS (`X25519MLKEM768`) with documented LAN browser compatibility evidence (no bespoke crypto, crypto-agile config); encrypted off-host PostgreSQL backup script + verified restore into a clean PG18 instance.
- **Acceptance criteria:** Nonzero `pytest` + isolated PG18 tests prove empty-DB migrations, rollback/repeatability, optimistic concurrency conflict, idempotency replay/payload-mismatch, append-only audit enforcement, capability denial, and distinct-manager re-auth; Playwright browser test completes authenticated UI → API → PG18 round trip; encrypted backup restore and TLS/PQ compatibility evidence signed off.
- **Stop gate:** Stop if Python/PG18/browser probes are unavailable, skipped, or zero-test. Record W01–W03 affected contract flags without claiming them finalised until M2.

---

### M2 — Quotation Vertical Slice & Production-Scale Pricing Closure
- **Predecessor:** M1 accepted; `fixtures/pricing.json` verified against legacy outputs; W01–W03 resolved; 231,000-product search & pricing p95 latency budget agreed.
- **Small task slices:**
  - **M2.1 Customers & 231k product catalogue (`erp/customers/`, `erp/catalogue/`):** Customer master (`account_ref`, `discount_rating`, `credit_limit`, `account_on_hold`, `tax_code`, `sage_customer_ref`), category/subcategory hierarchy, product master (`prod_code`, `man_code`, `description`, `list_price`, `cost_price`, `min_price`, `tax_code`, `stock_control_status`), and indexed search (`pg_trgm` + B-tree) built for ~231,000 products.
  - **M2.2 Discount rules & revision tracking (`erp/pricing/rules.py`):** Normalized discount rule tables matching confirmed legacy semantics + monotonic rule-set revision tracking that detects **both newly inserted applicable rules and updates/deletes**.
  - **M2.3 Python `Decimal` pricing engine (`erp/pricing/engine.py`):** Confirmed single-winner precedence (rejecting ambiguous ties), floor enforcement against `min_price` (missing floor blocks issue), line net, VAT (including VAT-exempt tickets), and totals verified against all golden fixtures.
  - **M2.4 Draft quotes & accountable overrides (`erp/quotes/`):** Draft create/replace with `expected_version`, pricing provenance per line, accountable overrides (actor + reason), below-floor distinct-manager approval bound to `(quote_id, version, pricing_revision, line_digest)`.
  - **M2.5 Approval invalidation & immutable issue (`erp/quotes/issue.py`):** Consistent row locking of aggregate and pricing references; invalidates approval on any draft edit **or newly inserted/modified applicable pricing rule** (forcing reprice/re-approval before issue); writes immutable `quote_snapshots` valid for `issue_local_date + 30 days` exclusive; atomic audit + idempotency; no stock posting.
  - **M2.6 Guarded 30-day expiry transition:** Explicit `issued → expired` lifecycle transition rejecting illegal transitions (`issued → draft`, `expired → issue/convert`).
  - **M2.7 Quotation UI & 231k-product performance benchmark (`web/src/quotes/`, `tests/perf/`):** Responsive quote builder, fast catalogue search, override reason + distinct-manager re-auth modal, immutable issued quote viewer; synthetic 231,000-product search & pricing benchmark.
- **Acceptance criteria:** Golden pricing arithmetic tests pass; PG18 tests verify optimistic conflicts, idempotency, below-floor rejection, approval invalidation on newly inserted rule, and snapshot immutability after price-list changes; 231k benchmark meets agreed budget; browser test creates, approves, issues, and reloads an immutable quote.
- **Stop gate:** Any unresolved W01–W03 row, unverified golden fixture, failing insert-invalidation test, or missed benchmark budget blocks M2 acceptance.

---

### M3 — Sales Orders, Purchasing & Goods Receipts
- **Predecessor:** M2 accepted; W04 resolved; order/PO numbering and credit-hold rules confirmed.
- **Small task slices:**
  - **M3.1 Sales orders (`erp/orders/`):** Quote-to-order conversion from immutable non-expired quote snapshots + direct order entry; guarded lifecycle transitions (`draft → confirmed → partially_fulfilled → fulfilled | cancelled`); credit-limit and `account_on_hold` manager override gate.
  - **M3.2 Independent line allocations (`erp/orders/allocations.py`):** Per-line allocation state (`ordered_qty`, `reserved_qty`, `delivered_qty`, `invoiced_qty`) enabling independent partial delivery and partial invoicing in M4.
  - **M3.3 Suppliers & Purchase Orders (`erp/purchasing/orders.py`):** Supplier master (`TADATA.SUPPLIERS` model), PO drafts → immutable issued snapshots.
  - **M3.4 Goods receipts (`erp/purchasing/receipts.py`):** Partial and full goods receipts against PO lines with source uniqueness (`(source_type, source_id, line_id)`) and cost capture.
  - **M3.5 Orders & Purchasing UI (`web/src/orders/`, `web/src/purchasing/`):** Quote conversion flow, order list/detail, credit-hold approval modal, PO builder, and goods-in receipt screens.
- **Acceptance criteria:** Nonzero PG18/API/browser tests verify guarded order transitions, expired-quote conversion rejection, credit-hold enforcement + manager override, PO snapshot immutability, and idempotent partial goods receipts.
- **Stop gate:** Unresolved W04 or missing order/PO mapping approvals block M3 acceptance.

---

### M4 — Inventory Ledger, Partial Fulfilment, Invoicing & Credit Notes
- **Predecessor:** M3 accepted; W05, W06, W08, W10 resolved (stock classification & null≠zero, partial billing authority, credit-note policy, expired-stock disposition).
- **Small task slices:**
  - **M4.1 Append-only signed-quantity inventory ledger (`erp/inventory/ledger.py`):** Immutable `stock_movements` table with signed quantities, source uniqueness, mandatory reason codes/notes, explicit linked reversals (`reverses_movement_id`), and DB constraints blocking UPDATE/DELETE. Enforces `stock_control_status` (`controlled | catalogue_only | unknown`) — null stock is never coerced to zero.
  - **M4.2 Separate reservations & expiry tracking (`erp/inventory/reservations.py`, `expiry.py`):** Reservations stored separately from ledger movements; optional expiry-date batch tracking (e.g. 10-year lithium smoke alarms) with reasoned write-off/disposition movements.
  - **M4.3 Random small category stock counts (`erp/inventory/counts.py`):** Regular scheduled generation of small manageable category counts assigned to a randomly selected active staff member; variance capture and manager-approved adjustment posting.
  - **M4.4 Partial delivery & dispatch (`erp/fulfilment/`):** Delivery manifests/notes against order allocations, partial dispatch recording, atomic ledger postings for stock-controlled items.
  - **M4.5 Partial/full invoicing & credit notes (`erp/billing/`):** Partial and full invoicing against eligible order/delivered allocations producing immutable invoice snapshots; manager-authorised partial/full credit notes as new immutable snapshots with optional linked stock-return movements.
  - **M4.6 Document PDF templates (`erp/documents/`):** Server-side PDF rendering from immutable snapshot records for quotes, delivery notes, POs, invoices, and credit notes.
  - **M4.7 Warehouse, Fulfilment & Billing UI (`web/src/inventory/`, `web/src/billing/`):** Stock ledger view, reasoned adjustments/reversals, assigned count queue, partial dispatch & partial invoicing screens, credit-note flow, and PDF download.
- **Acceptance criteria:** PG18 tests verify ledger immutability, source-uniqueness dedupe, unknown-control-status rejection of zero-coercion, independent partial delivery vs partial invoice allocations, credit-note snapshot + linked reversal atomicity, and random count assignment audit; browser E2E completes order → partial delivery → partial invoice → credit note.
- **Stop gate:** Any unresolved W05, W06, W08, or W10 row or unconfirmed stock-classification / billing-authority rule blocks M4 acceptance.

---

### M5 — Durable Outbox, Sage 50 Reconciliation, Supplier CSV Ingestion & Email
- **Predecessor:** M4 accepted for Sage reconciliation (W09 resolved); **supplier CSV/IMAP ingestion (W07) and outbound SMTP can begin independently as soon as M2 is accepted**.
- **Small task slices:**
  - **M5.1 Transactional outbox & durable job runner (`erp/jobs/`):** PostgreSQL-backed `outbox_jobs` written in the command's transaction; worker lease/expiry, bounded retry, dedupe key, and manual exception/retry UI (no in-memory-only queue, no false exactly-once claim).
  - **M5.2 Sage 50 reconciliation batches (`erp/integrations/sage/`):** Route (manual operator-clicked CSV batch vs ODBC) confirmed by W09 before connector build; **no direct Sage file writes**. Immutable batch manifests with control totals (row count, net, VAT, gross) covering daily invoices & credit notes, credit-limit/balance refresh, and occasional stock valuation/adjustment sync for P&L. Requires operator acknowledgement and row-level discrepancy reconciliation before selective retry.
  - **M5.3 Outbound SMTP (`erp/integrations/mail_out.py`):** Durable outbox dispatch of immutable quote/invoice/PO PDFs via SMTP with send-state audit and manual retry.
  - **M5.4 IMAP supplier CSV ingestion & Tailscale DeepSeek quarantine (`erp/integrations/pricelist_ingest/`):** Durable IMAP poller for cloud-hosted webmail storing source file checksum and supplier layout version. Unchanged layouts stage cleanly; **changed/unknown layouts are quarantined** and analysed via the local DeepSeek inference endpoint over Tailscale IP to suggest column mappings and flag anomalies. Staff/manager reviews and approves before committing prices (no autonomous pricing).
  - **M5.5 Operations & Reconciliation UI (`web/src/integrations/`):** Sage batch export/acknowledge/reconcile workflow, quarantined CSV mapping diff/approval view, and dead-letter job queue.
- **Acceptance criteria:** Nonzero integration tests cover outbox crash/lease-expiry retry without duplicate effect, redacted Sage accepted/rejected/duplicate reconciliation (including VAT-exempt tickets), CSV header-drift quarantine + mocked Tailscale inference review, and SMTP send audit.
- **Stop gate:** Unresolved W07 (for feeds) or W09 (for Sage, including explicit route decision between manual batch and ODBC), missing quarantine approval route, or any direct Sage file write blocks M5 acceptance.

---

### M6 — Legacy Firebird Migration, Rehearsal, Parallel Run & Cutover
- **Predecessor:** M1–M5 accepted.
- **Small task slices:**
  - **M6.1 Repeatable Firebird → PG18 ETL (`tools/migrate_legacy/`):** Read-only extraction from `TADATA.FDB` + `STOCKDB.FDB` migrating customers, suppliers, 231k catalogue, confirmed active discount rules, open quotes/orders, and opening stock (preserving `unknown` vs `0` vs positive). Cross-file `COALESCE(MAN_CODE, STOCKCODE)` orphans are quarantined for operator review, never silently dropped.
  - **M6.2 Automated migration reconciliation report:** Control totals comparing Firebird source vs PostgreSQL 18 target (counts, customer balances/credit limits, active catalogue prices/floors, open order totals, stock quantities).
  - **M6.3 Staging disaster-recovery & rollback rehearsal:** Full ETL on Linux staging host, encrypted off-host backup, wipe & restore to clean PG18, Neo4j rebuild from `knowledge/*.json`, and rollback verification.
  - **M6.4 Parallel run & staff UAT:** Representative daily quoting, ordering, partial fulfilment, invoicing, credit notes, and Sage 50 reconciliation run alongside legacy ERP until discrepancies reach zero.
  - **M6.5 Cutover runbook & signed go-live:** Freeze legacy writes, execute final ETL + control-total sign-off, verify LAN TLS + backup schedule, obtain operator sign-off.
- **Acceptance criteria:** Zero unreconciled control-total differences; tested restore and rollback evidence artifacts; accounts operator signs off Sage 50 trial; admin/manager/staff UAT signed off.
- **Stop gate:** No live cutover without tested restore evidence, zero unexplained reconciliation gaps, and explicit operator sign-off.

---

## Required `.env` Configuration Contract

A git-ignored `.env` file is required when enabling M0-Close verification and M1+ services:
- **PostgreSQL 18:** `DATABASE_URL`, `TEST_DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`
- **Auth & Sessions (M1+):** `SESSION_SECRET_KEY`, `CSRF_SECRET_KEY`, `ARGON2_TIME_COST`, `ARGON2_MEMORY_COST`
- **Neo4j Community (engineering-only sync, M1+):** `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD`
- **Local DeepSeek via Tailscale (M5 / dev agents):** `LOCAL_LLM_BASE_URL`, `LOCAL_LLM_API_KEY`, `LOCAL_LLM_MODEL`
- **Mail (M5):** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `IMAP_HOST`, `IMAP_PORT`, `IMAP_USER`, `IMAP_PASSWORD`
- **Legacy Firebird copies (M0.7 profiling & M6 ETL only):** `FIREBIRD_TADATA_PATH`, `FIREBIRD_STOCKDB_PATH`
- **Backups (M1.7+):** `BACKUP_ENCRYPTION_KEY`, `BACKUP_TARGET_PATH`

## Concept & Verification Boundary

`knowledge/roadmap.json` links `core`, `verify`, `policy`, `pricing`, `pricing-boundaries`, `precision`, `stock`, `sage`, `flows`, and `walkthrough-register`. Node 24 checks validate metadata and projection structure only; Python/`pytest`, isolated PostgreSQL 18, and browser/API runners produce the authoritative production-stack evidence from M0-Close onward.
