# Pricing evidence supplement: rating, flags and processing bindings (M0 — repaired for §§1–7)

Scope: M0 discovery only. Revision note: updated after auditing full `schema_summary_anonymised.md` §§4–7 (lines 630–2266). Prior drafts targeted 0-row tables (`DISCOUNT_MAPPINGS`, `SPECIAL_RATES`, `PROCITEMDISCOUNTS`, `GLASSOPS`, `PROCINVITEM`); those requests are retired and redirected to the **actually populated** tables below. No business behaviour is concluded from schema metadata alone.

Evidence labels follow `README.md`: **observed**, **reported**, **proposed**, **unknown**.

## 1. Populated vs 0-row discount tables (observed from §§2, 4, 5)

- **Populated `STOCKDB` discount tables:**
  - `DISCOUNTRATINGS` — 4 rows (`DISCCAT` VARCHAR(50) PK, `:1206`)
  - `STOCK_CAT_DISC` — 2,496 rows (`CATID` INT, `DISCCAT` VARCHAR(50), `DISCOUNT` FLOAT 0% null, 40 distinct, `:1426`)
  - `STOCKITEMDISCOUNTS` — 697 rows (`PRODCODE` VARCHAR(30), `DISCCAT` VARCHAR(50), `DISCOUNT` DOUBLE 0.1% null, 79 distinct, `:1410`)
  - `S_CAT_SPECIAL_DISCOUNTS` — 374 rows (`ACCOUNT_REF` VARCHAR(10), `CATID` INT, `DISCOUNT` FLOAT 0% null, 31 distinct, `:1442`)
  - `SPECIAL_STOCK_DISCOUNTS` — 254 rows (`CUSTID` VARCHAR(10), `PRODCODE` VARCHAR(30), `DISCOUNT` DOUBLE 0% null, 67 distinct, `:1394`)
  - `PROC_CAT_DISC` (84 rows, `:1351`), `P_CAT_SPECIAL_DISCOUNTS` (2 rows, `:1366`), `SPECIAL_PROC_DISCOUNTS` (1 row, `:1379`)
- **Populated catalogue/header/line linkage columns:**
  - `STOCKDB.PRICELISTDETAILS`: `PRODCODE` PK, `SUBCATAGORYID` FK, `EXVAT` DOUBLE, `COST_PRICE` DOUBLE, `MIN_PRICE` DOUBLE (0% null, 35,099 distinct), `ITEMDISCSET`/`CATDISCSET`/`CUSTDISCSET`/`SPECIAL_DISC_SET` INTEGER (`:1261–:1318`).
  - `TADATA.CUSTOMERS`: `ACCOUNT_REF` PK, `DISCOUNTRATING` VARCHAR(50) (5 distinct, 17.8% null).
  - `TADATA.INVOICE`: `TRANSID` PK, `CUSTREF` VARCHAR(10), `DISCOUNTRATING` VARCHAR(50) (5 distinct, 11.7% null), `VATCODE`, `VATRATE`.
  - `TADATA.INVOICEDETAILS`: `LINEID` PK, `TRANSID` FK, `STOCKCODE`, `MAN_CODE`, `SUBCATID`, `PRICE`, `DISC`, `DISCRATE`, `EXVAT`, `CALCULATED_PRICE`, `VAT`, `INCVAT`, `QTY`, `USERID`.
  - `TADATA.USERS` (14 rows, `:1175`): `USERID` PK, `OVERRIDE_DISCOUNTS`, `OVERRIDE_PRICES`, `CHANGESTOCK`, `SYSTEM_ADMIN`, `MANAGE_ORDERS`, `CAN_POST`.
  - `TADATA.TRANSMODS` (512,544 rows, `:1140`): `MID` PK, `TRANSID` FK, `MODIFIEDBY` VARCHAR(10) NOT NULL, `LINEDESCRIPTION` VARCHAR(250) NOT NULL (`ACTION` and `INVOICENUMBER` 100% null).
- **Confirmed 0-row tables (retired from M0.7 requests):** `STOCKDB.DISCOUNT_MAPPINGS`, `STOCKDB.SPECIAL_RATES`, `STOCKDB.PROCITEMDISCOUNTS`, `STOCKDB.GLASSOPS`, `STOCKDB.GLASSOPCATAGORIES`, `STOCKDB.SUBCATFILTERS`, `TADATA.PROCINVITEM` (`:1850`, `:2160–:2238`).
- **Still unavailable (requires M0.7 read-only Firebird profiling):** literal values/units in `DISCOUNT` columns, exact join between `CUSTOMERS.DISCOUNTRATING` (5 distinct) and `DISCOUNTRATINGS.DISCCAT` (4 distinct), precedence when multiple rules match, and actual override audit provenance.

## 2. Targeted M0.7 matched legacy output requests

All outputs must be redacted/pseudonymised with raw stored text values, annotated units, and `NULL` preserved distinctly from absent.

### R1a — Rating key join and `DISCOUNT` unit encoding
- Sample all 4 `DISCOUNTRATINGS.DISCCAT` values (pseudonymised) and their overlap with the 5 distinct `CUSTOMERS.DISCOUNTRATING` / `INVOICE.DISCOUNTRATING` values.
- Report min/max/sample distribution of `DISCOUNT` across `STOCK_CAT_DISC`, `STOCKITEMDISCOUNTS`, `S_CAT_SPECIAL_DISCOUNTS`, and `SPECIAL_STOCK_DISCOUNTS` to confirm whether values are percentage points (e.g. `0..100`), fractional multipliers (`0..1`), or currency amounts.

### R1b — Matched line calculation & precedence overlap tuples
- Extract matched `INVOICE` + `INVOICEDETAILS` + `PRICELISTDETAILS` + matching rows from all four populated stock-discount tables (`SPECIAL_STOCK_DISCOUNTS`, `STOCKITEMDISCOUNTS`, `S_CAT_SPECIAL_DISCOUNTS`, `STOCK_CAT_DISC`) for:
  1. Rating-present vs rating-absent lines in the same `SUBCATAGORYID` (varying list `PRICE` and `QTY` separately to prove % vs fixed currency and per-unit vs per-line `DISC`).
  2. Two accounts buying the same `PRODCODE`, differing only in a `SPECIAL_STOCK_DISCOUNTS` row (`CUSTID = CUSTREF`).
  3. Two accounts buying in the same `SUBCATAGORYID`, differing only in an `S_CAT_SPECIAL_DISCOUNTS` row (`ACCOUNT_REF = CUSTREF`).
  4. Overlap pairs where both `S_CAT_SPECIAL_DISCOUNTS` (customer×category) and `STOCKITEMDISCOUNTS` (item×rating) match, and where `SPECIAL_STOCK_DISCOUNTS` overlaps with category/item rules, to establish deterministic precedence.

### R2 — Override actor attribution and `*DISCSET` flags
- Check pseudonymised overlap between `USERS.USERID` (14 rows), `INVOICEDETAILS.USERID` (46 distinct), and `TRANSMODS.MODIFIEDBY` (58 distinct), plus sample redacted `TRANSMODS.LINEDESCRIPTION` patterns for price/discount overrides.
- Check whether `PRICELISTDETAILS.(ITEMDISCSET, CATDISCSET, CUSTDISCSET, SPECIAL_DISC_SET)` correlate 1:1 with rule existence in the four populated discount tables or independently toggle rule eligibility.

### R3 — Processing discount applicability check
- Aggregate check only: confirm whether `PROC_CAT_DISC` (84 rows), `P_CAT_SPECIAL_DISCOUNTS` (2 rows), and `SPECIAL_PROC_DISCOUNTS` (1 row) are referenced by any recent operational lines (since `TADATA.PROCINVITEM` and `STOCKDB.GLASSOPS` have 0 rows).

## 3. Unresolved decisions blocking M2 pricing approval

1. Precedence across `SPECIAL_STOCK_DISCOUNTS`, `STOCKITEMDISCOUNTS`, `S_CAT_SPECIAL_DISCOUNTS`, `STOCK_CAT_DISC`, and list price.
2. Exact unit and arithmetic base of `DISCOUNT` and why `INVOICEDETAILS.DISCRATE` does not always reconcile with `DISC`.
3. `PRICELISTDETAILS.MIN_PRICE` enforcement semantics (floor vs fixed vs advisory) and zero/below-cost edge cases.
4. Rounding stage and mode (unit vs line net, VAT per line vs document) and final PostgreSQL `numeric(p,s)` scales.
5. Whether `PROC_CAT_DISC` / processing discounts are in scope or retired legacy glass-processing tables.

## 4. Evidence boundary

Observed metadata cites `schema_summary_anonymised.md` §§1–7; no precedence, unit, floor rule, or scale is finalised until M0.7 profiling returns verified golden tuples into `fixtures/pricing.json`. Node 24 checks remain metadata-only.
