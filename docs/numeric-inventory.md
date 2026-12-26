# M0.2a — source-only financial field inventory (repaired for full §§1–7)

Scope: transcription of financial column evidence reported in `schema_summary_anonymised.md` §§1–7 into cited groups. No storage scale, rounding rule, precedence rule, tax rule or mapping is decided or proposed here. No inferred fields, no raw values, no calculations.

Revision note: prior draft read only lines 1–450 of `schema_summary_anonymised.md` and erroneously marked `INVOICE`, `INVOICEDETAILS`, `TRANSMODS`, `TRANS_PAYMENTS`, `USERS`, `SUPPLIERS`, `TRANSCONTROL`, and all `STOCKDB.*` tables as absent. All active-table §4 column records (lines 630–1455) and §5 empty-table confirmations (lines 1456–2238) are transcribed below.

Evidence labels (`README.md`): **observed** = declared column record in §4/§5 of the summary; **reported** = §3 prose statement not independently proven; **unknown** = not present in the summary (e.g. literal row ranges, fractional-digit histograms, Firebird `DECIMAL(p,s)` scale).

## Locator and scale conventions

- Column-record locator: `schema_summary_anonymised.md:<line>` points to the declared column bullet in §4/§5.
- **Scale/precision**: Firebird `DOUBLE` (IEEE 754 binary64) and `FLOAT` (IEEE 754 binary32) carry no declared decimal scale; Firebird `DECIMAL` entries in §4 are printed without `(p,s)` precision/scale. `VARCHAR(n)` / `CHAR(n)` lengths are quoted verbatim.
- Null/distinct values are quoted as reported (`EMPTY` = 100% null in this copy). Literal values are anonymised out, so measured min/max and fractional-digit histograms remain **unavailable** until read-only Firebird profiling runs.

## 1. Cost

| Field | Locator | Declared type | Declared scale/precision | Null / distinct as reported | Label |
|---|---|---|---|---|---|
| `STOCKDB.PRICELISTDETAILS.COST_PRICE` | `:1282` | `DOUBLE` | binary64 (no decimal scale) | `null=0.0%; distinct=32470` | observed |
| `TADATA.INVOICEDETAILS.SUPCOST` | `:814` | `FLOAT` | binary32 (no decimal scale) | `null=11.4%; distinct=10526` | observed |
| `TADATA.AUDIT_HEADER.FINANCE_CHARGE` | `:112` | `DECIMAL` | precision not reported | `EMPTY (100% null)` | observed |
| `TADATA.AUDIT_HEADER.INTEREST_RATE` | `:113` | `DOUBLE` | binary64 (no decimal scale) | `EMPTY (100% null)` | observed |

## 2. Price, floors and line/document amounts

| Field | Locator | Declared type | Declared scale/precision | Null / distinct as reported | Label |
|---|---|---|---|---|---|
| `STOCKDB.PRICELISTDETAILS.EXVAT` (gross sell list) | `:1275` | `DOUBLE` | binary64 | `null=0.0%; distinct=38663` | observed |
| `STOCKDB.PRICELISTDETAILS.MIN_PRICE` (**populated floor column**) | `:1297` | `DOUBLE` | binary64 | `null=0.0%; distinct=35099` | observed |
| `STOCKDB.PRICELISTDETAILS.MINIMUM_SALE_PRICE` | `:1284` | `DOUBLE` | binary64 | `EMPTY (100% null)` | observed |
| `STOCKDB.PRICELISTDETAILS.TRADE` | `:1273` | `DOUBLE` | binary64 | `EMPTY (100% null)` | observed |
| `STOCKDB.PRICELISTDETAILS.PRICE_PER_BOX` | `:1303` | `DOUBLE` | binary64 | `EMPTY (100% null)` | observed |
| `STOCKDB.PRICELISTSUBCATAGORIES.MIN_PRICE` | `:1342` | `DOUBLE` | binary64 | `EMPTY (100% null)` | observed |
| `TADATA.INVOICEDETAILS.PRICE` (gross/unit list) | `:785` | `DOUBLE` | binary64 | `null=0.5%; distinct=16827` | observed |
| `TADATA.INVOICEDETAILS.EXVAT` (reported = `CALCULATED_PRICE`) | `:796` | `DOUBLE` | binary64 | `null=0.5%; distinct=54694` | observed |
| `TADATA.INVOICEDETAILS.CALCULATED_PRICE` | `:822` | `DOUBLE` | binary64 | `null=0.5%; distinct=54678` | observed |
| `TADATA.INVOICEDETAILS.LINETOTAL` | `:835` | `FLOAT` | binary32 | `null=99.0%; distinct=4704` | observed |
| `TADATA.INVOICEDETAILS.BEFOREDISC` | `:786` | `DOUBLE` | binary64 | `EMPTY (100% null)` | observed |
| `TADATA.INVOICE.EXVAT` | `:689` | `DOUBLE` | binary64 | `null=1.9%; distinct=41571` | observed |
| `TADATA.INVOICE.GENINVOICETOT` | `:654` | `DOUBLE` | binary64 | `null=11.8%; distinct=33956` | observed |
| `TADATA.INVOICE.INCVAT` | `:659` | `DOUBLE` | binary64 | `null=1.9%; distinct=45915` | observed |
| `TADATA.INVOICE.AMOUNTPAID` | `:738` | `FLOAT` | binary32 | `null=57.8%; distinct=15282` | observed |
| `TADATA.TRANS_PAYMENTS.AMOUNTPAID` | `:1165` | `DOUBLE` | binary64 | `null=0.0%; distinct=15324` | observed |
| `TADATA.AUDIT_HEADER.GROSS_AMOUNT` / `OUTSTANDING` | `:125`, `:129` | `DOUBLE` | binary64 | `GROSS null=0.0%, distinct=14513`; `OUTSTANDING null=0.0%, distinct=879` | observed |
| `TADATA.DELIVERY_ENTRY.TOTAL_DUE`; `DELIVERY_ITEM.AMOUNTPAID`/`INCVAT`/`OWING` | `:393`, `:412–:414` | `DOUBLE` | binary64 | `null=0.0%; distinct=1` (1-row tables) | observed |

## 3. Quantities

| Field | Locator | Declared type | Declared scale/precision | Null / distinct as reported | Label |
|---|---|---|---|---|---|
| `STOCKDB.PRICELISTDETAILS.QTY_IN_STOCK` | `:1278` | `INTEGER` | integer | `null=94.0%; distinct=837` | observed |
| `TADATA.INVOICEDETAILS.QTY` | `:824` | `FLOAT` | binary32 (fractional possible) | `null=0.0%; distinct=217` | observed |
| `TADATA.INVOICEDETAILS.QTY_REC` | `:812` | `INTEGER` | integer | `null=87.1%; distinct=135` | observed |
| `TADATA.INVOICEDETAILS.QTY_REC_R` | `:849` | `FLOAT` | binary32 | `EMPTY (100% null)` | observed |
| `TADATA.INVOICEDETAILS.MINIMUM_QTY` / `BOXSIZE` | `:804`, `:832` | `FLOAT` | binary32 | `null=8.6%; distinct=1` each | observed |
| `TADATA.AUDIT_HEADER.ITEM_COUNT` | `:99` | `INTEGER` | integer | `EMPTY (100% null)` | observed |

## 4. Discounts (populated tables vs 0-row tables)

### 4.1 Populated discount fields and rule tables

| Field / table | Locator | Declared type | Null / distinct as reported | Label |
|---|---|---|---|---|
| `TADATA.CUSTOMERS.DISCOUNTRATING` | `:341` | `VARCHAR(50)` | `null=17.8%; distinct=5` | observed |
| `TADATA.INVOICE.DISCOUNTRATING` | `:686` | `VARCHAR(50)` | `null=11.7%; distinct=5` | observed |
| `TADATA.INVOICEDETAILS.DISC` (reported currency discount) | `:787` | `DOUBLE` | `null=0.5%; distinct=57759` | observed |
| `TADATA.INVOICEDETAILS.DISCRATE` (reported non-reconciling) | `:788` | `DOUBLE` | `null=16.3%; distinct=1000` | observed |
| `STOCKDB.PRICELISTDETAILS.ITEMDISCSET` / `CATDISCSET` / `CUSTDISCSET` / `SPECIAL_DISC_SET` | `:1285–:1288` | `INTEGER` | `95.3%/2`, `45.6%/2`, `87.7%/3`, `95.4%/2` | observed |
| `STOCKDB.DISCOUNTRATINGS` (4 rows) — `DISCCAT` | `:1206–:1214` | `VARCHAR(50)` PK | `null=0.0%; distinct=4` | observed |
| `STOCKDB.STOCK_CAT_DISC` (2,496 rows) — `CATID` INT, `DISCCAT` VARCHAR(50), `DISCOUNT` FLOAT, `TARGETPRICE` FLOAT | `:1426–:1440` | `FLOAT` | `DISCOUNT null=0.0%, distinct=40`; `TARGETPRICE EMPTY` | observed |
| `STOCKDB.STOCKITEMDISCOUNTS` (697 rows) — `PRODCODE` VARCHAR(30), `DISCCAT` VARCHAR(50), `DISCOUNT` DOUBLE, `AMOUNT` DOUBLE, `TARGETPRICE` FLOAT | `:1410–:1424` | `DOUBLE` / `FLOAT` | `DISCOUNT null=0.1%, distinct=79`; `AMOUNT` & `TARGETPRICE EMPTY` | observed |
| `STOCKDB.S_CAT_SPECIAL_DISCOUNTS` (374 rows) — `ACCOUNT_REF` VARCHAR(10), `CATID` INT, `DISCOUNT` FLOAT, `TARGETPRICE` FLOAT | `:1442–:1454` | `FLOAT` | `DISCOUNT null=0.0%, distinct=31`; `TARGETPRICE EMPTY` | observed |
| `STOCKDB.SPECIAL_STOCK_DISCOUNTS` (254 rows) — `CUSTID` VARCHAR(10), `PRODCODE` VARCHAR(30), `DISCOUNT` DOUBLE, `TARGETPRICE` FLOAT | `:1394–:1408` | `DOUBLE` / `FLOAT` | `DISCOUNT null=0.0%, distinct=67`; `TARGETPRICE EMPTY` | observed |
| `STOCKDB.PROC_CAT_DISC` (84 rows) — `CAT`, `DISCCAT`, `DISCOUNT` FLOAT | `:1351–:1364` | `FLOAT` | `DISCOUNT null=0.0%, distinct=13`; `TARGETPRICE EMPTY` | observed |
| `STOCKDB.P_CAT_SPECIAL_DISCOUNTS` (2 rows) — `ACCOUNT_REF`, `CAT`, `DISCOUNT` FLOAT | `:1366–:1377` | `FLOAT` | `DISCOUNT null=0.0%, distinct=2`; `TARGETPRICE EMPTY` | observed |
| `STOCKDB.SPECIAL_PROC_DISCOUNTS` (1 row) — `CUSTID`, `PRODCODE`, `DISCOUNT` DOUBLE | `:1379–:1392` | `DOUBLE` | `DISCOUNT null=0.0%, distinct=1`; `TARGETPRICE EMPTY` | observed |
| `TADATA.CUSTOMERS.DISCOUNT_TYPE` (`DECIMAL`), `DISCOUNT_RATE` (`DOUBLE`), `SETTLEMENT_DISC_RATE` (`DOUBLE`); `PRICELISTDETAILS.DISCRATE` (`DOUBLE`) | `:250–:253`, `:1274` | `DECIMAL`/`DOUBLE` | `EMPTY (100% null)` | observed |
| `TADATA.USERS` (14 rows) — `OVERRIDE_DISCOUNTS`, `OVERRIDE_PRICES`, `CHANGESTOCK`, `SYSTEM_ADMIN`, `MANAGE_ORDERS`, `CAN_POST` | `:1175–:1202` | `INTEGER` / `DECIMAL` | populated permission flags | observed |

### 4.2 Confirmed 0-row tables in §5 (retired as active-data targets)

`STOCKDB.DISCOUNT_MAPPINGS` (`:2160`), `STOCKDB.SPECIAL_RATES` (`:2220`), `STOCKDB.PROCITEMDISCOUNTS` (`:2208`), `STOCKDB.GLASSOPS` (`:2182`), `STOCKDB.GLASSOPCATAGORIES` (`:2169`), `STOCKDB.SUBCATFILTERS` (`:2231`), `TADATA.PROCINVITEM` (`:1850`), `TADATA.STOCK_AUDIT` (`:1932`), `TADATA.SUPPLIER_ORDER` (`:1981`), `TADATA.SUPPLIER_DETAILS` (`:1958`), and `TADATA.STOCKLOCATIONS` (`:1925`) all contain **0 rows** in the supplied copies.

## 5. Tax

| Field | Locator | Declared type | Null / distinct as reported | Label |
|---|---|---|---|---|
| `TADATA.INVOICE.VATRATE` | `:650` | `DOUBLE` | `null=11.6%; distinct=3` | observed |
| `TADATA.INVOICE.VATCODE` | `:673` | `VARCHAR(3)` | `null=11.7%; distinct=2` | observed |
| `TADATA.INVOICE.VATTOT` | `:655` | `DOUBLE` | `null=1.9%; distinct=27292` | observed |
| `TADATA.INVOICEDETAILS.TAXCODE` | `:794` | `VARCHAR(3)` | `null=2.7%; distinct=2` | observed |
| `TADATA.INVOICEDETAILS.VAT` | `:795` | `DOUBLE` | `null=0.5%; distinct=52417` | observed |
| `TADATA.INVOICEDETAILS.VATRATE` | `:808` | `FLOAT` | `null=22.2%; distinct=2` | observed |
| `TADATA.INVOICEDETAILS.INCVAT` | `:797` | `DOUBLE` | `null=0.5%; distinct=54970` | observed |
| `STOCKDB.PRICELISTDETAILS.TAX_CODE` | `:1281` | `VARCHAR(3)` NOT NULL | `null=0.0%; distinct=1` | observed |
| `TADATA.CUSTOMERS.DEF_TAX_CODE` / `VATCODE` / `OVERRIDE_TAX_CODE` | `:245`, `:345`, `:273` | `VARCHAR(3)` / `DECIMAL` | `DEF_TAX_CODE 0.0%/3`; `VATCODE 28.4%/1`; `OVERRIDE EMPTY` | observed |
| `TADATA.AUDIT_HEADER.TAX_AMOUNT` / `FOREIGN_TAX_AMOUNT` | `:124`, `:131` | `DOUBLE` | `EMPTY (100% null)` | observed |

## 6. Credit, balances and operational linkage context

- `TADATA.CUSTOMERS.CREDIT_LIMIT` (`DOUBLE`, null=7.0%, distinct=19, `:256`), `BALANCE` (`DOUBLE`, null=7.0%, distinct=109, `:278`), `ACCOUNT_ON_HOLD` (`DECIMAL`, null=45.1%, distinct=2, `:257`), `SAGE_CUSTOMER` (`INTEGER`, null=3.1%, distinct=2).
- `TADATA.SUPPLIERS` (149 rows, `:963–:1104`) — `ACCOUNT_REF` PK, `SAGE_SUPPLIER` (`INTEGER`, null=18.1%, distinct=1); financial monthly/credit columns 100% null.
- `TADATA.TRANSCONTROL` (8 rows, `:1118–:1138`) — 8 `TRANSTYPE` / `PREFIX` values governing document families in `INVOICE`.
- `TADATA.INVOICE` (233,002 rows, `:630–:770`) — `INVOICETYPE` (8 distinct), `ORIGINAL_REFERENCE` / `ORIGINAL_TYPE` (linked quote/order/invoice chain), `SUPPLIER_ORDERID` (27,104 distinct — supplier orders live in `INVOICE` while `SUPPLIER_ORDER` is 0 rows).
- `TADATA.TRANSMODS` (512,544 rows, `:1140–:1155`) — `MODIFIEDBY` VARCHAR(10) NOT NULL (58 distinct), `LINEDESCRIPTION` VARCHAR(250) NOT NULL; `ACTION` & `INVOICENUMBER` 100% null.
- `TADATA.INVOICEDETAILS.USERID` (`VARCHAR(15)`, null=24.3%, distinct=46, `:836`).

## 7. Remaining gaps requiring Firebird read-only profiling (M0.7)

- **Measured value ranges and fractional-digit histograms**: literal values are anonymised out, so min/max, sign distributions, fractional-digit spread on `DOUBLE`/`FLOAT` columns (especially `EXVAT`, `COST_PRICE`, `MIN_PRICE`, `PRICE`, `DISC`, `SUPCOST`, `QTY`), and half-penny rounding boundaries require read-only profiling of the local Firebird copies.
- **Confirmed business behaviour**: discount precedence across the populated `STOCKDB` tables, unit encoding (`DISCOUNT` percent vs multiplier vs currency), `MIN_PRICE` enforcement semantics, VAT-exempt tax-code mapping, and `QTY_IN_STOCK` null vs zero semantics require golden tuples and operator sign-off.
- **No storage scale decision** is finalised here; scale selection waits for M0.7 profiling evidence.
