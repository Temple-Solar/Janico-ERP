# Pricing discovery matrix (M0) — revision 5 (full schema §§1–7 repaired)

Discovery-only map of the legacy discount surface built from full `schema_summary_anonymised.md` §§1–7. No precedence order, active minimum-price semantics, effective discount unit, rounding rule or storage scale is finalised here until M0.7 Firebird profiling populates `fixtures/pricing.json`.
Evidence labels follow `README.md`: **observed**, **reported**, **proposed**, **unknown**.

Detailed binding and boundary requests are carried by `docs/pricing-bindings.md` and `docs/pricing-boundaries.md`.

## Evidence boundary

- **Observed:** Two Firebird 2.5.9 copies (`TADATA.FDB` and `STOCKDB.FDB`) with no declared foreign keys spanning files (`:62`). Product identity across files is semantic (`INVOICEDETAILS.STOCKCODE`/`MAN_CODE` ↔ `PRICELISTDETAILS.PRODCODE`/`MAN_CODE`).
- **Observed (repaired from full §4/§5):** Earlier drafts missed lines 630–2266 and targeted 0-row tables. The **actually populated** discount and floor surface in `STOCKDB.FDB` is:
  - `STOCKDB.DISCOUNTRATINGS` (4 rows: PK `DISCCAT` VARCHAR(50))
  - `STOCKDB.STOCK_CAT_DISC` (2,496 rows: PK `CATID, DISCCAT`, `DISCOUNT` FLOAT, `TARGETPRICE` EMPTY) — category × customer rating
  - `STOCKDB.STOCKITEMDISCOUNTS` (697 rows: PK `PRODCODE, DISCCAT`, `DISCOUNT` DOUBLE, `AMOUNT`/`TARGETPRICE` EMPTY) — item × customer rating
  - `STOCKDB.S_CAT_SPECIAL_DISCOUNTS` (374 rows: PK `ACCOUNT_REF, CATID`, `DISCOUNT` FLOAT, `TARGETPRICE` EMPTY) — **customer × category**
  - `STOCKDB.SPECIAL_STOCK_DISCOUNTS` (254 rows: PK `CUSTID, PRODCODE`, `DISCOUNT` DOUBLE, `TARGETPRICE` EMPTY) — **customer × item**
  - `STOCKDB.PROC_CAT_DISC` (84 rows), `STOCKDB.P_CAT_SPECIAL_DISCOUNTS` (2 rows), `STOCKDB.SPECIAL_PROC_DISCOUNTS` (1 row) — processing discount tables
  - `STOCKDB.PRICELISTDETAILS`: **`MIN_PRICE`** (`DOUBLE`, **0.0% null**, **35,099 distinct**), `EXVAT` (`DOUBLE`, 0% null), `COST_PRICE` (`DOUBLE`, 0% null), plus discount-set flags `ITEMDISCSET`, `CATDISCSET`, `CUSTDISCSET`, `SPECIAL_DISC_SET` (`INTEGER`).
- **Observed (retired 0-row tables in §5):** `STOCKDB.DISCOUNT_MAPPINGS`, `STOCKDB.SPECIAL_RATES`, `STOCKDB.PROCITEMDISCOUNTS`, `STOCKDB.GLASSOPS`, `STOCKDB.GLASSOPCATAGORIES`, `STOCKDB.SUBCATFILTERS`, and `TADATA.PROCINVITEM` all contain **0 rows** and are retired as active-data discovery targets.
- **Guardrail:** Schema identifiers, declared PK/FKs, null percentages, and distinct counts do not prove precedence, unit semantics (percentage vs currency), active floor enforcement, or rounding order; matched legacy tuples (M0.7) remain mandatory.

## Dimension matrix (eight tagged rows)

### 1. `rating` — discount ratings

- **Observed:** `TADATA.CUSTOMERS.DISCOUNTRATING` (`VARCHAR(50)`, 17.8% null, 5 distinct), `TADATA.INVOICE.DISCOUNTRATING` (`VARCHAR(50)`, 11.7% null, 5 distinct), and `STOCKDB.DISCOUNTRATINGS.DISCCAT` (`VARCHAR(50)` PK, 4 distinct). `DISCCAT` is the key on `STOCK_CAT_DISC` (2,496 rows, 4 distinct `DISCCAT`) and `STOCKITEMDISCOUNTS` (697 rows, 4 distinct `DISCCAT`), plus `PROC_CAT_DISC` (84 rows, 9 distinct `DISCCAT`). `STOCKDB.DISCOUNT_MAPPINGS` has 0 rows.
- **Competing interpretations (hypotheses):** `DISCOUNT` in rating-keyed tables is a percentage rate (e.g. `15.0` = 15% off list `PRICE`), a multiplier, or a fixed currency deduction per unit/line; `CUSTOMERS.DISCOUNTRATING` may map directly to `DISCOUNTRATINGS.DISCCAT` plus one unrated/default value (5 vs 4 distinct).
- **Matched observation request:** See `docs/pricing-bindings.md` §4 R1a/R1b — sample matched `CUSTOMERS.DISCOUNTRATING` ↔ `DISCOUNTRATINGS.DISCCAT` ↔ `STOCK_CAT_DISC` / `STOCKITEMDISCOUNTS` rows and corresponding `INVOICEDETAILS.(PRICE, DISC, DISCRATE, EXVAT, QTY)` tuples varying base price and quantity.

### 2. `product` — item-level rules and customer-product exceptions

- **Observed:**
  - Item × rating: `STOCKDB.STOCKITEMDISCOUNTS` (697 rows, PK `PRODCODE, DISCCAT`, `DISCOUNT` DOUBLE, `AMOUNT`/`TARGETPRICE` 100% null).
  - **Customer × item:** `STOCKDB.SPECIAL_STOCK_DISCOUNTS` (254 rows, PK `CUSTID, PRODCODE`, 43 distinct `CUSTID`, 197 distinct `PRODCODE`, `DISCOUNT` DOUBLE, `TARGETPRICE` 100% null).
  - Catalogue flags: `PRICELISTDETAILS.ITEMDISCSET` (95.3% null, 2 distinct) and `SPECIAL_DISC_SET` (95.4% null, 2 distinct).
  - `STOCKDB.SPECIAL_RATES` has 0 rows (retired).
- **Competing interpretations:** `SPECIAL_STOCK_DISCOUNTS` overrides all lower-specificity rules (single winner); `STOCKITEMDISCOUNTS` overrides category rules; flags act as lookup accelerators vs hard gates.
- **Matched observation request:** Matched `INVOICEDETAILS` tuples for two accounts buying the same `PRODCODE` where one account has a `SPECIAL_STOCK_DISCOUNTS` row (`CUSTID = ACCOUNT_REF`) and the other falls back to `STOCKITEMDISCOUNTS` / `STOCK_CAT_DISC`.

### 3. `category` — category/subcategory rules and customer-category exceptions

- **Observed:**
  - Category × rating: `STOCKDB.STOCK_CAT_DISC` (2,496 rows, PK `CATID, DISCCAT`, FK `CATID → PRICELISTSUBCATAGORIES.SUBCATAGORYID`, `DISCOUNT` FLOAT, 641 distinct `CATID`).
  - **Customer × category:** `STOCKDB.S_CAT_SPECIAL_DISCOUNTS` (374 rows, PK `ACCOUNT_REF, CATID`, FK `CATID → PRICELISTSUBCATAGORIES.SUBCATAGORYID`, 127 distinct `ACCOUNT_REF`, 68 distinct `CATID`, `DISCOUNT` FLOAT).
  - Catalogue flags: `PRICELISTDETAILS.CATDISCSET` (45.6% null, 2 distinct) and `CUSTDISCSET` (87.7% null, 3 distinct). `STOCKDB.SUBCATFILTERS` has 0 rows (retired).
- **Competing interpretations:** Customer-category (`S_CAT_SPECIAL_DISCOUNTS`) beats item×rating or vice versa; category×rating (`STOCK_CAT_DISC`) acts as default when no special rule matches; `CATDISCSET` gates category lookup.
- **Matched observation request:** Matched two-account tuples in the same `SUBCATAGORYID` with `S_CAT_SPECIAL_DISCOUNTS` present vs absent, and paired with/without `STOCK_CAT_DISC`.

### 4. `processing` — processing discounts

- **Observed:** `TADATA.PROCINVITEM`, `STOCKDB.PROCITEMDISCOUNTS`, `STOCKDB.GLASSOPS`, and `STOCKDB.GLASSOPCATAGORIES` all have **0 rows** (`:1850`, `:2169`, `:2182`, `:2208`). Three small processing discount tables are populated in `STOCKDB`: `PROC_CAT_DISC` (84 rows, PK `CAT, DISCCAT`), `P_CAT_SPECIAL_DISCOUNTS` (2 rows, PK `ACCOUNT_REF, CAT`), and `SPECIAL_PROC_DISCOUNTS` (1 row, PK `CUSTID, PRODCODE`). `TADATA.INVOICE.PROCINVOICETOT` has 1 distinct value (11.8% null).
- **Competing interpretations:** Processing discounts are dormant legacy glass-processing artifacts unused in current wholesale trading, OR `PROC_CAT_DISC` still participates for a narrow subset of categories.
- **Matched observation request:** Confirm with operator / M0.7 query whether any active quotes/invoices in the last 24 months use `PROC_CAT_DISC`, `P_CAT_SPECIAL_DISCOUNTS`, or `SPECIAL_PROC_DISCOUNTS` (if unused, mark out of scope for successor).

### 5. `flags` — discount / override flags and actor attribution

- **Observed:** `TADATA.USERS` (14 rows, `:1175–:1202`) explicitly defines `OVERRIDE_DISCOUNTS` (INTEGER, 71.4% null, 2 distinct) and `OVERRIDE_PRICES` (INTEGER, 71.4% null, 2 distinct). `TADATA.INVOICEDETAILS.USERID` (`VARCHAR(15)`, 24.3% null, 46 distinct, `:836`) and `TADATA.TRANSMODS.MODIFIEDBY` (`VARCHAR(10)` NOT NULL, 58 distinct, `:1149`) both record actors, though no declared FK binds them to `USERS.USERID`. `PRICELISTDETAILS` carries `ITEMDISCSET`, `CATDISCSET`, `CUSTDISCSET`, `SPECIAL_DISC_SET`.
- **Competing interpretations:** `USERS` flags gate manual override UI; `INVOICEDETAILS.USERID` records the line creator/editor; `PRICELISTDETAILS.*DISCSET` flags cache rule existence or toggle eligibility.
- **Matched observation request:** See `docs/pricing-bindings.md` §4 R2 — verify whether `INVOICEDETAILS.USERID` / `TRANSMODS.MODIFIEDBY` match `USERS.USERID` and whether `*DISCSET` flags match presence in the populated discount tables.

### 6. `minimum` — minimum-price floors

- **Observed (repaired):** **`STOCKDB.PRICELISTDETAILS.MIN_PRICE`** (`DOUBLE`, **0.0% null**, **35,099 distinct values** across 230,897 rows, `:1297`) is populated across the entire catalogue, whereas `PRICELISTDETAILS.MINIMUM_SALE_PRICE` (`:1284`) and `TARGETPRICE` across discount tables are 100% null.
- **Competing interpretations (`U` = unconstrained calculated unit price, `T` = `PRICELISTDETAILS.MIN_PRICE`):**
  - **Floor policy:** output is `max(U, T)`; manual override below `T` requires manager credentials (operator-reported successor policy).
  - **Fixed/target price:** output is `T` regardless of `U`.
  - **Advisory/no enforcement:** output is `U` even when `U < T`, with `MIN_PRICE` warning-only or cost-derived.
- **Matched observation request:** Sample redacted legacy lines where `U < MIN_PRICE`, `U = MIN_PRICE`, and `U > MIN_PRICE` (plus check `MIN_PRICE = 0` or `MIN_PRICE < COST_PRICE` prevalence in M0.7) to confirm how legacy behaves and align successor floor enforcement. Deferred to `docs/pricing-boundaries.md`.

### 7. `rounding` — precision and rounding

- **Observed:** `INVOICEDETAILS.(PRICE, DISC, DISCRATE, VAT, EXVAT, INCVAT, CALCULATED_PRICE)` and `PRICELISTDETAILS.(EXVAT, COST_PRICE, MIN_PRICE)` are IEEE 754 `DOUBLE`; `QTY`, `SUPCOST`, `VATRATE` are `FLOAT`.
- **Competing interpretations:** Unit-net rounded before multiplying by `QTY` vs exact unit × `QTY` rounded at line net; VAT computed per rounded line net vs on document net; half-up vs half-even.
- **Matched observation request:** Native-preserving redacted tuples at half-penny boundaries and VAT-exempt tickets (`docs/pricing-boundaries.md`, M0.7 profiling).

### 8. `overlap` — precedence between applicable rules

- **Observed:** Four populated stock-discount layers exist (`SPECIAL_STOCK_DISCOUNTS`, `STOCKITEMDISCOUNTS`, `S_CAT_SPECIAL_DISCOUNTS`, `STOCK_CAT_DISC`) plus list price (`PRICELISTDETAILS.EXVAT`). All `LASTMODIFIED` columns are 100% null.
- **Competing interpretations:** Single-winner precedence (`customer-item > item×rating > customer-category > category×rating > list`, or `customer-item > customer-category > item×rating > category×rating > list`), best-price-for-customer wins, or additive stacking.
- **Matched observation request:** Matched legacy lines where two or more of the four populated tables match simultaneously (e.g. a customer with both `S_CAT_SPECIAL_DISCOUNTS` and `STOCKITEMDISCOUNTS` on the same item), reporting raw inputs and resulting `INVOICEDETAILS.(PRICE, DISC, DISCRATE, EXVAT)`.

## Verification evidence and boundaries

Node 24 built-in tests (`node --test test/*.test.mjs`) validate concept metadata and deterministic projection only and do not verify pricing behaviour. Python/`pytest` golden tests against confirmed M0.7 legacy tuples and isolated PostgreSQL 18 evidence remain mandatory before M2 acceptance.
