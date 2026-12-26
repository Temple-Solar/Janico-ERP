# Pricing boundaries: minimum enforcement and rounding evidence supplement (M0 — repaired)

Status: discovery evidence only. No final scales, precedence, legacy behaviour or M1/M2 policy is approved here. Labels follow `README.md` conventions: **observed**, **reported**, **proposed**, **unknown**.

## Observed schema evidence (repaired from full §§1–7)

- **`STOCKDB.PRICELISTDETAILS.MIN_PRICE`** (`DOUBLE`, **0.0% null**, **35,099 distinct values** across 230,897 rows, `schema_summary_anonymised.md:1297`) is the populated minimum-price column in the legacy catalogue. By contrast, `PRICELISTDETAILS.MINIMUM_SALE_PRICE` (`:1284`), `DISCRATE` (`:1274`), `TRADE` (`:1273`), and `TARGETPRICE` across populated discount tables are 100% null.
- `STOCKDB.PRICELISTDETAILS.EXVAT` (`DOUBLE`, 0% null) is gross sell list; `COST_PRICE` (`DOUBLE`, 0% null) is maintained system cost; `QTY_IN_STOCK` (`INTEGER`, 94.0% null) is sparse stock on hand.
- `TADATA.INVOICEDETAILS`: `PRICE`, `DISC`, `DISCRATE`, `VAT`, `EXVAT`, `INCVAT`, `CALCULATED_PRICE` are Firebird `DOUBLE`; `QTY`, `SUPCOST`, `VATRATE` are `FLOAT`. Reported semantics (§3): `EXVAT = CALCULATED_PRICE`, `INCVAT = EXVAT × VAT rate`, `DISC` is currency discount, `DISCRATE` (16.3% null) does not always reconcile with `DISC`.
- No declared foreign keys span `TADATA.FDB` and `STOCKDB.FDB` (`:62`).

## Minimum enforcement candidates (proposed semantics, not legacy proof)

Let `U` be the unconstrained calculated unit price and `T` be `PRICELISTDETAILS.MIN_PRICE` in the same item/customer/date context. Actual legacy outputs remain **unknown** until M0.7 Firebird profiling supplies matched redacted tuples.

| Candidate policy | U < T | U = T | U > T | Override prompt (proposed successor) | Legacy actual output |
|---|---:|---:|---:|---|---|
| floor | output T | output T | output U | distinct manager credentials when override result < T | unknown (M0.7) |
| fixed negotiated price | output T | output T | output T | distinct manager credentials when override result < negotiated price | unknown (M0.7) |
| no enforcement / advisory | output U | output U | output U | warning only; override still accountable | unknown (M0.7) |

## Requested M0.7 raw evidence

1. Aggregate profile of `PRICELISTDETAILS.MIN_PRICE`: count of `MIN_PRICE = 0`, `MIN_PRICE < 0`, `MIN_PRICE < COST_PRICE`, `MIN_PRICE > EXVAT`, and fractional-digit histogram (0dp..6dp/>6dp).
2. Native-preserving redacted tuples for unit, line and document rounding: unit list (`PRICE`), discount (`DISC`/`DISCRATE`), line net (`EXVAT`/`CALCULATED_PRICE`), line `VAT`, `INCVAT`, document `EXVAT`/`VATTOT`/`INCVAT`, and a VAT-exempt ticket (preserve raw stored `DOUBLE`/`FLOAT` text without pre-rounding).
3. Matched legacy tuples for `U < MIN_PRICE`, `U = MIN_PRICE`, and `U > MIN_PRICE` in the same context, plus operator confirmation of successor behaviour when `MIN_PRICE` is `0` or missing (proposed policy: missing floor blocks issue).
4. Clarification of VAT-exempt ticket tax codes (`INVOICE.VATCODE` 2 distinct, `INVOICEDETAILS.TAXCODE` 2 distinct, `CUSTOMERS.DEF_TAX_CODE` 3 distinct) and whether zero VAT alone identifies exemption.

## Rounding cautions

- `EXVAT = CALCULATED_PRICE` does not prove whether unit, line, and total rounding share one stage; native-preserving M0.7 tuples at half-penny boundaries are required.
- Six decimal places vs four decimal places for internal unit costs and calculated unit prices remains **proposed** pending M0.7 fractional-digit histograms.

## Knowledge link

Concept record `knowledge/pricing-boundaries.json` links to `core` with requirements `pricing`, `precision`, and `goldens`.
