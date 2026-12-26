# Stock-control classification — M0 discovery only

Scope: classification evidence for stock-controlled vs catalogue-only vs unknown
products. No inventory code, automatic classification, or runtime behaviour is
defined here. Concept record `knowledge/stock.json` declares requirement key `stock`.

## Concept

Stock-control status is a separate concept from quantity state:

- **Quantity state** — what the catalogue/operational data says about quantity:
  value **missing** (column null or unpopulated for that row), **explicit zero**
  (a recorded 0 value), or **positive** (recorded > 0). Missing is not zero.
- **Movement evidence** — recorded stock movements/reasons exist (append-only
  ledger proposed for the successor; legacy presence unconfirmed).
- **Expiry evidence** — expiry/lifetime metadata exists and is usable for
  tickets (operator-reported example: smoke alarms with 10yr lithium battery),
  or expiry applicability has been explicitly checked and recorded as not
  applicable.

**One proposed conservative threshold** — default disposition is unknown; a
product moves to a candidate classification only on positive evidence from
aggregate requests plus operator confirmation, and only without contradicting
signals:

- **Stock-controlled candidate** requires all three together: explicit quantity
  state (recorded zero or positive — not missing), corroborating movement
  evidence (at least one movement record referencing that product, with a reason
  reference), and expiry applicability checked (metadata present or explicitly
  recorded as not applicable), with no contradiction between those signals.
- **Catalogue-only candidate** requires affirmative non-control evidence (a
  confirmed intentional absence of quantity tracking, e.g. verified legacy flag
  or operator confirmation) with no contradicting quantity/movement/expiry
  signals. Missing movement records or null quantity alone never suffice.
- **Unknown** otherwise: incomplete evidence or conflicting evidence, including
  movement evidence with missing quantity, null quantity without affirmative
  non-control confirmation, or positive quantity without movement corroboration.

Null population percentages are aggregates, not behavioural proof (schema
summary §§1–3). No definitive legacy mapping or automatic classification is
asserted.

## Evidence basis (all observed/reported from supplied inputs)

| Input | Observed metadata | Label |
|---|---|---|
| `STOCKDB.FDB` `PRICELISTDETAILS` (§3) | `QTY_IN_STOCK` is 94.0% null; `PRODCODE` PK; `SUBCATAGORYID` FK to `PRICELISTSUBCATAGORIES`; `COST_PRICE`, `EXVAT` populated semantics reported; `MINIMUM_SALE_PRICE`, `DISCRATE`, `TRADE` 100% null; `PRICELASTCHANGED` 18.5% null | observed aggregates |
| `TADATA.FDB` `INVOICEDETAILS` (§3) | item identity `COALESCE(MAN_CODE, STOCKCODE)`; `CANCEL_ITEM` active/cancelled; `SUPCOST` per-unit supplier cost; `DATECREATED` unreliable/future | observed aggregates / reported semantics |
| Cross-file linkage (§2) | No declared FK spanning files; `STOCKCODE`/`MAN_CODE` vs `PRODCODE`/`MAN_CODE` link is semantic/application-level | observed |
| `STOCKDB` / `TADATA` stock tables (§4–§5) | `STOCKDB.PRICELISTDETAILS.QTY_IN_STOCK` is `INTEGER` (94.0% null, 837 distinct, `:1278`); `TADATA.STOCK_AUDIT` (`:1932`), `TADATA.STOCKLOCATIONS` (`:1925`), and `STOCKDB.GLASSOPS` (`:2182`) all have **0 rows** — confirming there is no populated legacy stock-movement audit table (ledger is greenfield in PostgreSQL 18) | observed |

## Classification decision table (proposed criteria, not legacy proof)

| Proposed classification | Discriminating observations required | Current status |
|---|---|---|
| **Stock-controlled** | Explicit quantity state (recorded zero or positive, not null/missing) AND corroborating movement evidence (movement record referencing the product, with reason reference) AND expiry applicability checked (metadata present or explicitly recorded as not applicable) AND no contradiction among those signals | Not yet evidenced for any product; aggregate requests below required |
| **Catalogue-only** | Affirmative non-control evidence (confirmed intentional absence of quantity tracking) AND no contradicting quantity/movement/expiry signals; null quantity or missing movement records alone never suffice | Not yet evidenced; 94% null alone does not establish catalogue-only |
| **Unknown** | Default disposition. Incomplete or contradictory evidence: `QTY_IN_STOCK` null/missing without affirmative non-control confirmation; movement evidence with missing quantity; positive quantity without movement corroboration; expiry applicability unresolved, or any conflict between quantity, movement and expiry signals | Expected default disposition until aggregate responses confirm coverage |

Decision rule *proposed*: default unknown; move to controlled/catalogue-only
only on positive evidence from aggregate requests plus operator confirmation,
with no contradiction. Controlled requires explicit quantity AND corroborating
movement AND checked expiry applicability together. Catalogue-only requires
affirmative non-control evidence. Movement evidence with missing quantity, or
null quantity with no affirmative confirmation, remains unknown. This avoids
equating null (`QTY_IN_STOCK` 94.0% null) with explicit zero.

## Redacted aggregate requests (aggregates only — no literal row values)

These are proposed read-only aggregate queries against the supplied copies,
to be run later in a discovery environment; results to be recorded as counts
and null percentages only.

| ID | Target | Aggregate requested | Discriminates |
|---|---|---|---|
| Q1 | `PRICELISTDETAILS` `QTY_IN_STOCK` | total rows; count null/missing; count = 0; count > 0; distinct count | Missing vs explicit zero vs positive |
| Q2 | `PRICELISTDETAILS` grouped by `SUBCATAGORYID` | per-subcategory counts of null, zero, positive `QTY_IN_STOCK` (counts only) | Whether null pattern is category-structured or uniform |
| Q3 | `PRICELISTDETAILS` `PRICELASTCHANGED` | count null vs populated; min/max date aggregates only | Freshness of catalogue rows, not stock proof |
| Q4 | `STOCKDB` candidate stock/movement tables (e.g. `GLASSOPS` family; table set to confirm from full STOCKDB inventory) | row counts; distinct movement-type counts; presence/absence of reason-code column; date range aggregates | Movement evidence existence |
| Q5 | `STOCKDB` expiry-related columns (to confirm whether any exist in the active-table inventory) | count populated vs null; distinct range aggregates only | Expiry evidence existence |
| Q6 | `TADATA.INVOICEDETAILS` | count lines with `STOCKCODE` null, `MAN_CODE` null, both null; counts only | Operational item identity coverage for semantic cross-file join |
| Q7 | Semantic join `COALESCE(MAN_CODE, STOCKCODE)` ↔ `PRODCODE`/`MAN_CODE` computed in application layer | unmatched count, matched count aggregates | Coverage of catalogue↔operational linkage (no schema FK) |

All literal values, identifiers and personal data must remain redacted in
returned results (counts, percentages, distinct counts only).

## Redacted walkthrough examples (no literal rows)

Each example below corresponds to one row of the decision table above.

- **Observed aggregate statement:** "94% of `PRICELISTDETAILS` rows have
  `QTY_IN_STOCK` null." Interpretation: 6% populated could be explicit zero
  or positive; the 94% could be catalogue-only, unpopulated, or uncontrolled.
  Cannot distinguish without Q1/Q2/Q4/Q5 responses. Disposition for those rows
  is unknown.
- **Proposed controlled case (matches Stock-controlled row):** a row with
  explicit recorded quantity 0 or positive, at least one corroborating movement
  record referencing the product with a reason reference, expiry applicability
  checked (metadata present or explicitly recorded as not applicable), and no
  conflicting signals → controlled candidate pending operator confirmation.
- **Proposed catalogue-only case (matches Catalogue-only row):** a row with
  null quantity, pricing metadata present, affirmative non-control evidence
  confirmed (intentional absence of quantity tracking, not just unpopulated
  data), and no movement or expiry signal contradicting that evidence →
  catalogue-only candidate pending operator confirmation. Null quantity or
  missing movement records alone do not establish this case.
- **Proposed unknown cases (match Unknown row):** a row with null quantity and
  no movement reference obtainable, with no affirmative non-control evidence;
  a movement record with missing quantity (contradictory/incomplete evidence);
  or a positive quantity with no corroborating movement history → unknown.
- **Expiry example (operator-reported):** smoke alarms with 10yr lithium
  battery lifetime — expiry applicability must be checked and recorded from
  confirmed columns/metadata (present, or explicitly not applicable); it is not
  inferred from schema names and alone does not push a product to controlled
  without explicit quantity and movement evidence.

## Explicit gaps and unresolved decisions

1. No stock movement table, reason-code table or expiry column is confirmed
   from §§1–3; Q4/Q5 must first confirm whether they exist in `STOCKDB`.
2. Meaning of 94.0% null `QTY_IN_STOCK` unconfirmed (catalogue-only vs
   unpopulated vs uncontrolled).
3. Semantic cross-file linkage is not schema-enforced (§2): match coverage
   unknown until Q7.
4. Meaning of explicit 0 vs missing for legacy rows requires legacy-data
   confirmation; legacy numeric precision profiling remains open.
5. Stock adjustment reasons, random small category counts assigned to staff,
   and manager approval for below-minimum overrides are operator-reported
   policy candidates, not legacy-verified behaviour.
6. Affirmative non-control evidence for catalogue-only products is not yet
   identified in the legacy schema; source of that confirmation remains open.
