# Janico ERP

## M0.1 starter and concept contract

This is the M0 engineering-knowledge starter for the Janico ERP successor. Scope is version-controlled concept metadata, an offline deterministic Neo4j projection and Node 24 validation tests. It deliberately contains no ERP services, database connection, graph driver, shell command, customer knowledge, or JavaScript financial business logic.
All findings below are discovery inputs; they do not approve M1 or define business behaviour solely from schema identifiers or aggregate statistics.

## Knowledge JSON contract

Each artifact owner adds one record per artifact at `knowledge/<id>.json`:

```json
{
  "id": "core",
  "kind": "concept",
  "title": "Janico ERP engineering knowledge catalogue",
  "source": "README.md",
  "requirements": ["catalogue"],
  "links": []
}
```

Rules enforced by `validateConcept(record)` in `tools/concept.mjs`:

- Exact fields: `id`, `kind`, `title`, `source`, `requirements`, `links`; extra or missing fields fail.
- `id` is a stable lowercase slug (`^[a-z0-9]+(?:-[a-z0-9]+)*$`).
- `kind` is `concept`, `decision`, or `rule`.
- `title` is a non-empty string.
- `source` is a normalized repo-relative POSIX path. Absolute paths, backslashes, `.`/`..` segments, empty segments and non-normalized forms fail. The validator checks syntax only, not file existence.
- `requirements` is a non-empty unique array of current brief keys. Accepted keys are the planned M0 catalogue: `catalogue`, `local`, `graphGrowth`, `legacy`, `stock`, `precision`, `pricing`, `goldens`, `workflow`, `policies`, `verification`, `nojs`, `roadmap`, `review`. New keys require an explicit contract update.
- `links` is a unique array of target record IDs; targets must use the slug format and must not self-link. Their existence is checked by the projection over the full catalogue.

`validateConcept` returns the record unchanged when valid and throws an `Error` when invalid.

### Parameterized Neo4j rebuild projection (`tools/project.mjs`)

`project(records)` accepts an array of concept records, validates them (rejecting non-arrays, malformed records, duplicate IDs and dangling link targets), and returns deterministic `{nodes, edges}` alongside static, parameterized `cypher` (`$nodes`, `$edges`) for an atomic catalogue-owned (`knowledgeOwner = 'janico-catalogue'`) rebuild without `DETACH`. Empty input returns `{nodes: [], edges: []}` so only catalogue-owned nodes/edges are cleared. Existing `buildProjection(records)` in `tools/concept.mjs` remains an offline preview that rejects empty input. Neither executes against a live Neo4j driver in M0.

### Existing offline projection preview (`buildProjection`)

`buildProjection(records)` validates all records, rejects duplicate IDs and unresolved link targets, and returns deterministic `nodes`, `edges`, and Cypher text. Nodes are sorted `Concept`/`Decision`/`Rule` records plus sorted `Requirement` nodes. Edges are sorted `SATISFIES` requirement links and `REFERENCES` concept links. Cypher uses escaped literals and `MERGE`/`SET` statements for offline Neo4j Community projection. No driver, network call, or customer record is involved.

## Evidence labels

Use these labels when recording knowledge:

- **observed**: directly verified from supplied metadata or source evidence, e.g. schema counts and declared constraints.
- **reported**: supplied or legacy-documented meaning not independently proven, e.g. table purpose descriptions.
- **proposed**: design or contract choices awaiting approval, not verified legacy behaviour.
- **unknown**: unresolved decision or missing evidence requiring confirmation.

## Discovery findings from `schema_summary_anonymised.md` §§1–7

- Observed: two Firebird 2.5.9 copies exist (`TADATA.FDB` and `STOCKDB.FDB`); TADATA has 66 user tables (28 populated, 38 empty, 1,612,981 rows), STOCKDB has 21 user tables (14 populated, 7 empty, 236,297 rows). There are no declared foreign keys spanning the two files; operational line `STOCKCODE`/`MAN_CODE` linkage to catalogue `PRODCODE`/`MAN_CODE` is semantic at application level. Schema summary §§1–7 describes copies, not independent behavioural proof.
- Observed: document types share `TADATA.INVOICE` (233,002 rows; 8 distinct `INVOICETYPE`, `ORIGINAL_REFERENCE`/`ORIGINAL_TYPE`, `SUPPLIER_ORDERID` 27,104 distinct while `TADATA.SUPPLIER_ORDER` has 0 rows). Account invoices use `INVOICENUMBER` prefix `INV` with `INVOICETYPE = INVOICE` and `CASHCUSTOMER = 0`. `INVOICE.TRANSDATE` is the business date; `INVDATE` and `DATEEXPIRES` are 100% null in this copy.
- Observed: on `TADATA.INVOICEDETAILS` (716,986 rows), financial columns (`PRICE`, `DISC`, `DISCRATE`, `VAT`, `EXVAT`, `INCVAT`, `CALCULATED_PRICE`) are Firebird `DOUBLE` and `QTY`, `SUPCOST`, `VATRATE`, `LINETOTAL` are `FLOAT`. Reported semantics: `EXVAT` equals `CALCULATED_PRICE` (net line total after discount); `INCVAT = EXVAT × VAT rate`; `PRICE` is gross/unit list price; `DISC` is currency discount, not a percentage; `DISCRATE` is sparse (16.3% null) and does not reconcile with `DISC`; `SUPCOST` is supplier cost per unit; item identity is `COALESCE(MAN_CODE, STOCKCODE)`; `CANCEL_ITEM` distinguishes active/cancelled lines; `DATECREATED` has unreliable/future dates. `QTY_REC` (INTEGER, 87.1% null) and `USERID` (VARCHAR(15), 24.3% null) are also populated.
- Observed: on `STOCKDB.PRICELISTDETAILS` (230,897 rows), `COST_PRICE` (`DOUBLE`, 0% null) is maintained system cost, `EXVAT` (`DOUBLE`, 0% null) is gross sell list, and **`MIN_PRICE` (`DOUBLE`, 0% null, 35,099 distinct)** is populated across the catalogue, whereas `MINIMUM_SALE_PRICE`, `DISCRATE`, and `TRADE` are 100% null. Discount-set flags `ITEMDISCSET`, `CATDISCSET`, `CUSTDISCSET`, `SPECIAL_DISC_SET` are populated INTEGER columns; `QTY_IN_STOCK` is `INTEGER` (94.0% null); `PRICELASTCHANGED` is 18.5% null; `PRODCODE` is primary key and `SUBCATAGORYID` links to `PRICELISTSUBCATAGORIES`.
- Observed: active populated discount tables in `STOCKDB.FDB` are `DISCOUNTRATINGS` (4 rows), `STOCK_CAT_DISC` (2,496 rows: `CATID, DISCCAT`), `STOCKITEMDISCOUNTS` (697 rows: `PRODCODE, DISCCAT`), `S_CAT_SPECIAL_DISCOUNTS` (374 rows: `ACCOUNT_REF, CATID`), `SPECIAL_STOCK_DISCOUNTS` (254 rows: `CUSTID, PRODCODE`), `PROC_CAT_DISC` (84 rows), `P_CAT_SPECIAL_DISCOUNTS` (2 rows), and `SPECIAL_PROC_DISCOUNTS` (1 row). By contrast, `DISCOUNT_MAPPINGS`, `SPECIAL_RATES`, `PROCITEMDISCOUNTS`, `GLASSOPS`, `GLASSOPCATAGORIES`, `SUBCATFILTERS`, `TADATA.PROCINVITEM`, `TADATA.STOCK_AUDIT`, `TADATA.SUPPLIER_ORDER`, and `TADATA.SUPPLIER_DETAILS` all have **0 rows** in this copy. `TARGETPRICE`, `MODIFIEDBY`, and `LASTMODIFIED` across discount tables are 100% null. `TRANSMODS` (512,544 rows) is the edit audit log with `ACTION` and `INVOICENUMBER` 100% null; `TRANS_PAYMENTS.DATE_ALLOCATED` is 100% null; `USERS` (14 rows) stores explicit permission flag columns (`OVERRIDE_DISCOUNTS`, `OVERRIDE_PRICES`, `CHANGESTOCK`, `SYSTEM_ADMIN`, `MANAGE_ORDERS`, `CAN_POST`, etc.).
- Reported: table purposes and legacy semantics in the schema summary are descriptions, not independent behavioural proof. Null percentages and distinct counts do not establish business rules.

## Unresolved business decisions and gaps

- Pricing precision and rounding: legacy numeric precision must be profiled before final storage scales. Six decimal places for internal unit costs and calculated unit prices is proposed only.
- Discount precedence and semantics: legacy discount ratings, customer-product exceptions, customer-category exceptions, processing discounts, discount flags, minimum-price semantics and rounding require representative golden examples verified against existing behaviour.
- Stock classification: the distinction between stock-controlled and catalogue-only products is unresolved; null stock must not be equated with zero stock without confirmation.
- VAT rules: VAT-exempt tickets and tax-code/rate handling need confirmed business rules; no tax rules are fixed from schema identifiers.
- Sage 50 integration: ODBC versus file/manual-batch route, invoice/credit-note sync cadence, occasional stock sync for P&L, reconciliation and field mappings remain unresolved.
- Legacy workflow and Firebird discovery: actual business workflow analysis, representative fixtures and supplier CSV layout-change handling remain discovery work.
- Quote expiry of 30 days is an operator-reported policy candidate, not legacy-behaviour verification.

## Verification evidence and boundaries

Node 24 built-in test discovery (`node --test test/*.test.mjs`) checks `test/concept.test.mjs`, `test/project-api.test.mjs`, `test/projection-regression.test.mjs`, `test/business-cells.test.mjs`, and `test/business-grid.test.mjs`. It verifies seed contract validity, malformed `../id` rejection, deterministic offline and parameterized Cypher projections with requirement links and no customer nodes, requirement-key allow-list validation, and staged M0 business-grid equality. No `package.json` dependency is required. Python/pytest and isolated PostgreSQL 18 evidence remain mandatory for M0-Close and the production stack and are not claimed by these Node metadata checks. A zero-test result is not coverage evidence; Forge output is the authoritative verification record.
