# M0.2 — Numeric evidence profile (costs, prices, quantities, discounts, tax) — repaired

Scope: precision assessment built on the repaired `docs/numeric-inventory.md` covering full `schema_summary_anonymised.md` §§1–7. Discovery evidence only: fixes no tax rule, discount precedence, stock classification, rounding policy or Sage mapping, and takes **no final storage-scale decision**. Six decimal places for internal unit costs and calculated unit prices (versus four decimal places) remains **proposed, awaiting M0.7 profiling**.

Evidence labels follow `README.md`: **observed** = declared column record in §4/§5; **reported** = §3 prose statement; **proposed** = candidate awaiting approval; **unknown** = missing evidence (literal ranges, fractional histograms, legacy rounding comparisons).

---

## 1. Tabulated type/scale evidence by category

### 1.1 Costs
- `STOCKDB.PRICELISTDETAILS.COST_PRICE` — **observed** `DOUBLE` (IEEE 754 binary64, no decimal scale), `null=0.0%`, `distinct=32,470` (`:1282`).
- `TADATA.INVOICEDETAILS.SUPCOST` — **observed** `FLOAT` (IEEE 754 binary32, ~7 significant digits, no decimal scale), `null=11.4%`, `distinct=10,526` (`:814`).
- `TADATA.AUDIT_HEADER.FINANCE_CHARGE` (`DECIMAL`) / `INTEREST_RATE` (`DOUBLE`) — **observed**, both 100% null.
- Key observation: `SUPCOST` is 32-bit `FLOAT` while `COST_PRICE` is 64-bit `DOUBLE`, so binary float drift between catalogue cost and historical line cost is structurally expected.

### 1.2 Prices, floors and document amounts
- `STOCKDB.PRICELISTDETAILS.EXVAT` (`DOUBLE`, `0.0%` null, 38,663 distinct) and **`MIN_PRICE`** (`DOUBLE`, `0.0%` null, 35,099 distinct) are populated across all 230,897 products; `MINIMUM_SALE_PRICE` and `TRADE` are `DOUBLE` 100% null.
- `TADATA.INVOICEDETAILS.PRICE`, `EXVAT`, `CALCULATED_PRICE` are `DOUBLE` (`0.5%` null, 16,827 / 54,694 / 54,678 distinct); `LINETOTAL` is `FLOAT` (`99.0%` null, 4,704 distinct).
- `TADATA.INVOICE.EXVAT`, `GENINVOICETOT`, `INCVAT` are `DOUBLE` (`1.9%–11.8%` null); `AMOUNTPAID` is `FLOAT` (`57.8%` null); `TRANS_PAYMENTS.AMOUNTPAID` is `DOUBLE` (`0.0%` null).
- `TADATA.AUDIT_HEADER.GROSS_AMOUNT` / `OUTSTANDING` are `DOUBLE` (`0.0%` null, 14,513 / 879 distinct).

### 1.3 Quantities
- `STOCKDB.PRICELISTDETAILS.QTY_IN_STOCK` — **observed** `INTEGER`, `94.0%` null, `837` distinct (`:1278`). Stock-on-hand is integer in legacy; null stock must not be equated with zero.
- `TADATA.INVOICEDETAILS.QTY` — **observed** `FLOAT`, `0.0%` null, `217` distinct (`:824`). Whether fractional quantities actually occur in operational lines must be measured in M0.7.
- `TADATA.INVOICEDETAILS.QTY_REC` — **observed** `INTEGER`, `87.1%` null, `135` distinct (`:812`).

### 1.4 Discounts
- Populated rule columns are `FLOAT` (`STOCK_CAT_DISC.DISCOUNT`, `S_CAT_SPECIAL_DISCOUNTS.DISCOUNT`, `PROC_CAT_DISC.DISCOUNT`, `P_CAT_SPECIAL_DISCOUNTS.DISCOUNT`) and `DOUBLE` (`STOCKITEMDISCOUNTS.DISCOUNT`, `SPECIAL_STOCK_DISCOUNTS.DISCOUNT`, `SPECIAL_PROC_DISCOUNTS.DISCOUNT`). All `TARGETPRICE` columns across populated discount tables are 100% null (`FLOAT`).
- Line columns: `INVOICEDETAILS.DISC` (`DOUBLE`, `0.5%` null, 57,759 distinct) and `DISCRATE` (`DOUBLE`, `16.3%` null, 1,000 distinct; reported not to reconcile with `DISC`).
- Customer/header rating keys: `CUSTOMERS.DISCOUNTRATING` (`VARCHAR(50)`, `17.8%` null, 5 distinct), `INVOICE.DISCOUNTRATING` (`VARCHAR(50)`, `11.7%` null, 5 distinct), `DISCOUNTRATINGS.DISCCAT` (`VARCHAR(50)`, `0.0%` null, 4 distinct).

### 1.5 Tax
- `TADATA.INVOICE.VATRATE` (`DOUBLE`, `11.6%` null, 3 distinct), `VATCODE` (`VARCHAR(3)`, `11.7%` null, 2 distinct), `VATTOT` (`DOUBLE`, `1.9%` null, 27,292 distinct).
- `TADATA.INVOICEDETAILS.TAXCODE` (`VARCHAR(3)`, `2.7%` null, 2 distinct), `VAT` (`DOUBLE`, `0.5%` null, 52,417 distinct), `VATRATE` (`FLOAT`, `22.2%` null, 2 distinct), `INCVAT` (`DOUBLE`, `0.5%` null, 54,970 distinct).
- `STOCKDB.PRICELISTDETAILS.TAX_CODE` (`VARCHAR(3)` NOT NULL, 1 distinct); `CUSTOMERS.DEF_TAX_CODE` (`VARCHAR(3)`, `0.0%` null, 3 distinct).

### 1.6 Availability matrix

| Category | Declared types | Null%/distinct | Measured ranges | Fractional-digit histogram | Legacy-vs-candidate rounding comparison |
|---|---|---|---|---|---|
| Costs | **observed** (`DOUBLE`/`FLOAT`) | **observed** | unavailable (M0.7) | unavailable (M0.7) | unavailable (M0.7) |
| Prices & floors | **observed** (`DOUBLE`/`FLOAT`) | **observed** | unavailable (M0.7) | unavailable (M0.7) | unavailable (M0.7) |
| Quantities | **observed** (`INTEGER`/`FLOAT`) | **observed** | unavailable (M0.7) | unavailable (M0.7) | unavailable (M0.7) |
| Discounts | **observed** (`FLOAT`/`DOUBLE`/`VARCHAR`) | **observed** | unavailable (M0.7) | unavailable (M0.7) | unavailable (M0.7) |
| Tax | **observed** (`DOUBLE`/`FLOAT`/`VARCHAR`) | **observed** | unavailable (M0.7) | unavailable (M0.7) | unavailable (M0.7) |

---

## 2. Floating-noise and rounding considerations

Almost every populated legacy financial column is IEEE 754 `DOUBLE` or `FLOAT` (not fixed-scale `DECIMAL`), so `0.1`, `0.2`, and `20%` VAT multipliers carry binary representation noise in Firebird. In the successor ERP, PostgreSQL `numeric(p,s)` and Python `Decimal` eliminate floating-point drift, while M0.7 profiling must still measure whether legacy unit prices/costs carry >2dp or >4dp fractions and how legacy rounds line net and VAT.

---

## 3. Candidate storage scale assessment (proposed, unapproved)

Two candidates remain open until M0.7 profiling measures real fractional-digit histograms on `PRICELISTDETAILS.COST_PRICE`, `EXVAT`, `MIN_PRICE`, and `INVOICEDETAILS.PRICE`, `SUPCOST`, `QTY`, `EXVAT`, `VAT`:
- **Candidate A (4dp unit amounts):** quantities `numeric(15,3)`, unit amounts `numeric(19,4)`, percentages `numeric(7,4)`, currency totals `numeric(19,2)`.
- **Candidate B (6dp internal unit costs/prices):** quantities `numeric(15,3)`, internal unit costs & calculated unit prices `numeric(19,6)`, percentages `numeric(7,4)`, currency totals `numeric(19,2)`.

No scale or rounding mode (half-up vs half-even) is frozen until M0.7 profiling returns measured fractional distributions and boundary fixtures.

---

## 4. Boundary probes (proposed fixtures, NOT legacy observations)

| Probe | Exact computation | 2dp (half-up / half-even / trunc) | 6dp (half-up / half-even / trunc) | Distinguishes |
|---|---|---|---|---|
| 1 | `0.005 × 1 = 0.005` | `0.01 / 0.00 / 0.00` | `0.005000` all | mode at 2dp; preserved at 6dp |
| 2 | `0.004999 × 1 = 0.004999` | `0.00` all | `0.004999` all | mode-independent |
| 3 | `0.123456 × 3 = 0.370368` | line `0.37`; unit-first `0.36` | `0.370368` all | unit-first vs line-first quantisation |
| 4 | `0.004999 × 231000 = 1154.769` | `1154.77 / 1154.77 / 1154.76` | `1154.769000` all | truncation differs at 2dp |
| 5 | `0.004999 × 0.875 = 0.004374125` | `0.00` all | `0.004374` all | 9dp exact value |
| 6 | VAT 20% on net `12.345` | gross direct `14.81`; tax `2.47 / 2.47 / 2.46` | `14.814000` | separate tax quantisation |
| 7 | `0.123456 × 231000 = 28518.336` | `28518.34 / 28518.34 / 28518.33` | `28518.336000` all | magnitude probe |

---

## 5. Measurement protocol and M0.7 profiling requests (P0)

Run read-only aggregate profiling against local copies of `TADATA.FDB` and `STOCKDB.FDB`:
- **R1 — populated discount rule values & units:** value range, unit classification (percent vs multiplier vs currency), and rating label join between `CUSTOMERS.DISCOUNTRATING`, `DISCOUNTRATINGS.DISCCAT`, `STOCK_CAT_DISC`, `STOCKITEMDISCOUNTS`, `S_CAT_SPECIAL_DISCOUNTS`, `SPECIAL_STOCK_DISCOUNTS`, and `PROC_CAT_DISC`.
- **R2 — populated numeric ranges & fractional histograms:** per-field non-null count, min/max, sign counts, fractional-digit bins (`0dp..6dp/>6dp`), and fractional-`QTY` count on `PRICELISTDETAILS.(EXVAT, COST_PRICE, MIN_PRICE, QTY_IN_STOCK)` and `INVOICEDETAILS.(PRICE, DISC, DISCRATE, EXVAT, CALCULATED_PRICE, VAT, INCVAT, SUPCOST, QTY)`.
- **R3 — reconciliation aggregates:** histograms of `PRICE * QTY - DISC - EXVAT`, `EXVAT * VATRATE - VAT`, `EXVAT + VAT - INCVAT`, `DISCRATE` vs `DISC` divergence, and VAT rate/tax-code distribution including exempt tickets.
- **R4 — legacy rounding & minimum-price fixtures:** 10–15 redacted boundary tuples populating `fixtures/pricing.json` (`expected` + `evidence`).

## 6. Verification boundary

Node 24 metadata tests (`node --test test/*.test.mjs`) validate knowledge record structure and projection only. Real Python/`pytest` and isolated PostgreSQL 18 numeric storage tests are mandatory from M0-Close onward.
