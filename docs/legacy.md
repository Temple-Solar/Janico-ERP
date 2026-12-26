# Legacy Firebird two-copy discovery map (M0) — provenance-repaired

Scope: discovery only for the `legacy` requirement. No database access, migration
code or independently verified legacy behaviour. Concept record contribution:
`knowledge/legacy.json`.

Citation convention: `schema_summary_anonymised.md:<start>-<end>` is a line range
verified against the supplied summary. README citations use the exact section
heading plus a short unique source phrase (quoted), deliberately avoiding README
line numbers because line counting on the supplied file is unreliable.

Provenance labels used below, per README.md §"Evidence labels" bullets
"**observed**", "**reported**", "**proposed**", "**unknown**":

- **Declared** — structure/metadata stated in `schema_summary_anonymised.md` §§0–2
  (facts about what the summary reports, not behavioural proof).
- **Reported semantics** — meaning asserted by summary prose, principally §3
  headed "Verified business semantics". The supplied summary is the only input;
  nothing in this document is independently verified against legacy behaviour.
- **Hypothesis** — proposed predicate or interpretation awaiting confirmation.
- **Unknown** — unresolved decision or missing evidence.

Provenance note (documented disagreement): README.md §"Discovery findings from
`schema_summary_anonymised.md` §§1–3" reports the §3 findings under bullets
"Observed:", and the summary heading at schema_summary_anonymised.md:64 reads
"Verified business semantics". Neither is independent behavioural verification:
the supplied README states under §"M0.1 starter and concept contract" that "All
findings below are discovery inputs; they do not approve M1 or define business
behaviour solely from schema identifiers or aggregate statistics." README.md
§"Evidence labels" defines "**reported**" as "supplied or legacy-documented
meaning not independently proven", so §3 claims are labelled **Reported
semantics** in this map. No README line number is asserted.

## Claim map (compact, per-claim citation)

| Claim | Label | Citation |
|---|---|---|
| Report metadata `Generated: 2026-12-20 02:47 UTC` | Declared metadata | schema_summary_anonymised.md:3 |
| Copies `TADATA.FDB` (873,234,432 bytes), `STOCKDB.FDB` (61,644,800 bytes); Firebird 2.5.9 embedded via `fdb` 2.0.4; opened read-only, live production files not queried | Declared metadata | schema_summary_anonymised.md:5-9 |
| Aggregate-only anonymisation: identifiers, row counts, null %, distinct counts, constraint names; no literal values or personal data | Declared metadata | schema_summary_anonymised.md:11 |
| Inventory counts: TADATA 66 tables/28 populated/38 empty/1,612,981 rows/1,198 columns/0 views/5 triggers/16 procedures; STOCKDB 21 tables/14 populated/7 empty/236,297 rows/306 columns/0 views/1 trigger/12 procedures | Declared metadata | schema_summary_anonymised.md:15-18 |
| Purpose descriptions of TADATA.FDB and STOCKDB.FDB (prose, not behavioural proof) | Reported semantics (descriptive prose) | schema_summary_anonymised.md:20,22 |
| No views defined in either database | Declared metadata | schema_summary_anonymised.md:24 |
| TADATA declared FK links: `INVOICEDETAILS`/`JOBCOM`/`JOB_STATUS_HISTORY`/`TRANSMODS`/`TRANS_PAYMENTS` TRANSID → `INVOICE.TRANSID`; `PROCINVITEM` LINEID → `INVOICEDETAILS.LINEID`; `DELIVERY_ITEM` → `DELIVERY_ENTRY`; `DELIVERY_ENTRY` → `DELIVERY_MANIFEST`; primary keys list | Declared metadata | schema_summary_anonymised.md:26-44 |
| STOCKDB declared FK links: `PRICELISTDETAILS.SUBCATAGORYID` → `PRICELISTSUBCATAGORIES.SUBCATAGORYID`; `PRICELISTSUBCATAGORIES.PRICELISTID` → `PRICELIST.PRICELISTID`; `SPECIAL_RATES.PRODCODE` → `PRICELISTDETAILS.PRODCODE`; `STOCK_CAT_DISC`/`S_CAT_SPECIAL_DISCOUNTS` CATID → `PRICELISTSUBCATAGORIES.SUBCATAGORYID`; `DISCOUNT_MAPPINGS`/`PROCITEMDISCOUNTS`/`STOCKITEMDISCOUNTS` → `DISCOUNTRATINGS.DISCCAT`; primary keys `PRODCODE`, `SUBCATAGORYID`, `PRICELISTID`, `PRICELISTCATAGORY`, `DISCCAT` | Declared metadata | schema_summary_anonymised.md:46-60 |
| No declared foreign keys span the two files; only semantic/application-level linkage exists | Declared metadata (absence); "semantic/application-level" wording is summary assertion | schema_summary_anonymised.md:62 |
| Document header→line join chain `INVOICE.TRANSID` → `INVOICEDETAILS.TRANSID`, plus `TRANSMODS`, `TRANS_PAYMENTS`, `JOBCOM`, `JOB_STATUS_HISTORY` TRANSID joins | Reported semantics (§3) | schema_summary_anonymised.md:64,66 |
| All document types share `INVOICE`; account invoices use prefix `INV`, `INVOICETYPE = INVOICE`, `CASHCUSTOMER = 0`; cash/credit/quote/supplier-order prefixes share the table | Reported semantics (§3) | schema_summary_anonymised.md:67 |
| Business/reporting date is `INVOICE.TRANSDATE`; `INVOICE.INVDATE` 100% null in this copy | Reported semantics (§3) | schema_summary_anonymised.md:68 |
| `INVOICEDETAILS`: `EXVAT` equals `CALCULATED_PRICE`; `INCVAT = EXVAT × VAT rate`; `PRICE` gross/unit list; `DISC` currency discount not %; `DISCRATE` sparse 16.3% null; `SUPCOST` supplier cost per unit; item identity `COALESCE(MAN_CODE, STOCKCODE)` | Reported semantics (§3) | schema_summary_anonymised.md:69 |
| `INVOICEDETAILS.CANCEL_ITEM` distinguishes active/cancelled lines; `DATECREATED` unreliable/future, not business date | Reported semantics (§3) | schema_summary_anonymised.md:70 |
| `STOCKDB.PRICELISTDETAILS`: `COST_PRICE` maintained system cost; `EXVAT` gross sell list; `MINIMUM_SALE_PRICE`, `DISCRATE`, `TRADE` 100% null; `PRICELASTCHANGED` 18.5% null; `QTY_IN_STOCK` 94.0% null; `PRODCODE` PK; `SUBCATAGORYID` FK | Reported semantics (§3) | schema_summary_anonymised.md:71 |
| `TRANSMODS` audit log: `ACTION`/`INVOICENUMBER` 100% null; `TRANS_PAYMENTS.DATE_ALLOCATED` 100% null, `PAYMENT_DATE` populated | Reported semantics (§3) | schema_summary_anonymised.md:72-73 |
| `USERS` permission flags including discount/price override; password values excluded | Reported semantics (§3) | schema_summary_anonymised.md:74 |
| Discount tables split across category/item/account tables; `TARGETPRICE`, `MODIFIEDBY`, `LASTMODIFIED` largely empty | Reported semantics (§3) | schema_summary_anonymised.md:75 |
| Null stock must not be equated with zero stock; stock-controlled vs catalogue-only distinction unresolved | Unknown (supported by 94.0% null report only) | schema_summary_anonymised.md:71; README.md §"Unresolved business decisions and gaps" bullet "Stock classification:" |
| Quote expiry 30 days is an operator-reported policy candidate, not legacy verification | Reported candidate (operator, not summary) | README.md §"Unresolved business decisions and gaps" bullet "Quote expiry of 30 days" |
| Snapshot alignment: whether copies were read at one instant and aggregates cover aligned periods | Unknown | schema_summary_anonymised.md:3,5-9 (report metadata only, not business date) |

Two-copy inventory at a glance (declared counts, schema_summary_anonymised.md:17-18):

| Copy | User tables | Populated | Empty | Rows | Views | Triggers | Procedures |
|---|---:|---:|---:|---:|---:|---:|---:|
| TADATA.FDB | 66 | 28 | 38 | 1,612,981 | 0 | 5 | 16 |
| STOCKDB.FDB | 21 | 14 | 7 | 236,297 | 0 | 1 | 12 |

Trigger/procedure bodies are not supplied, but §6 (`schema_summary_anonymised.md:2239-2259`) names all 5 TADATA triggers (`POST_NEW_FAX`, `TA_DELETED_TRANS`, `TA_NEW_FAX`, `TA_NEW_TRANS`, `TA_UPDATED_TRANS`), 16 TADATA procedures, 1 STOCKDB trigger (`T$_PRICELISTID`), and 12 STOCKDB procedures. Section 5 (`:1456-2238`) confirms that `TADATA.SUPPLIER_ORDER` (0 rows; active supplier orders live in `TADATA.INVOICE` via `SUPPLIER_ORDERID`, 27,104 distinct), `TADATA.SUPPLIER_DETAILS` (0 rows), `TADATA.STOCK_AUDIT` (0 rows — greenfield stock ledger in Postgres), `TADATA.PROCINVITEM` (0 rows), and `STOCKDB.(DISCOUNT_MAPPINGS, SPECIAL_RATES, PROCITEMDISCOUNTS, GLASSOPS, GLASSOPCATAGORIES, SUBCATFILTERS)` (0 rows each) are empty in the supplied copies.

## Candidate product joins (hypotheses; no invented join)

No declared FK spans the two copies (schema_summary_anonymised.md:62).

| Candidate predicate | Basis | Label / status |
|---|---|---|
| Operational `COALESCE(MAN_CODE, STOCKCODE)` ↔ catalogue `PRICELISTDETAILS.PRODCODE` (PK) | Reported identity rule (schema_summary_anonymised.md:69) and PK/fetchable FK (schema_summary_anonymised.md:54,60) | Hypothesis; precedence and uniqueness unverified |
| Operational `MAN_CODE` ↔ catalogue `MAN_CODE` | `MAN_CODE` present in both copies' prose (schema_summary_anonymised.md:62) | Hypothesis; **not a foreign key**; namespace semantics unknown |
| Operational `STOCKCODE` ↔ catalogue `PRODCODE` | `STOCKCODE` on lines, `PRODCODE` PK (schema_summary_anonymised.md:60,62,69) | Hypothesis; equality semantics unverified |
| `SUPCOST` ↔ `COST_PRICE` | Unit-cost fields (schema_summary_anonymised.md:62,69,71) | Hypothesis; reconciliation metric, not an identity join |

Unknowns: what `MAN_CODE` denotes; whether `COALESCE` precedence reflects legacy
behaviour or only summary wording (schema_summary_anonymised.md:69); whether one
`MAN_CODE` maps to multiple `PRODCODE` values (schema_summary_anonymised.md:60
lists only PK, no uniqueness of MAN_CODE).

## Redacted match/orphan/collision checks (updated with §4 cardinalities; overlap still M0.7)

Section 4 of `schema_summary_anonymised.md` provides individual column null% and distinct counts (no literal values, `:11`):
- `TADATA.INVOICEDETAILS` (716,986 rows): `STOCKCODE` VARCHAR(30) `null=8.5%, distinct=23,558` (`:820`); `MAN_CODE` VARCHAR(30) `null=8.4%, distinct=21,025` (`:821`).
- `STOCKDB.PRICELISTDETAILS` (230,897 rows): `PRODCODE` VARCHAR(30) PK `null=0.0%, distinct=230,897` (`:1295`); `MAN_CODE` VARCHAR(30) `null=0.0%, distinct=230,105` (`:1296` — confirms **at least ~792 `MAN_CODE` collisions** across `PRODCODE` rows!).

Cross-file overlap checks below remain **Unknown** until M0.7 read-only profiling runs:

| Check | Definition | Result |
|---|---|---|
| Operational match | Distinct operational item keys resolving to a catalogue `PRODCODE`/`MAN_CODE` | Unknown |
| Operational orphans | Operational keys with no catalogue counterpart | Unknown |
| Catalogue orphans | Catalogue rows absent from operational lines | Unknown |
| MAN_CODE collision | One `MAN_CODE` resolving to multiple `PRODCODE` candidates | Unknown |
| Namespace collision | `STOCKCODE` values overlapping `MAN_CODE` values under `COALESCE` precedence | Unknown |
| Cost drift | Aggregate comparison `SUPCOST` vs `COST_PRICE` | Unknown (metric only) |

Redaction method proposed: aggregate counts, null percentages and distinct counts
only; keyed/hashed counts permitted; no literal account, customer, product code or
value emitted (schema_summary_anonymised.md:11).

## Cross-file uncertainty and evidence requests

1. Snapshot alignment — confirm both copies were read at the same point in time
   and whether aggregates cover an aligned period (schema_summary_anonymised.md:3,5-9).
2. Identity semantics — confirm `COALESCE(MAN_CODE, STOCKCODE)` precedence, what
   `MAN_CODE` denotes, and whether `MAN_CODE` is unique per catalogue item
   (schema_summary_anonymised.md:60,62,69).
3. Aggregate extraction — distinct counts, null% and overlap aggregates for
   `INVOICEDETAILS.STOCKCODE`, `INVOICEDETAILS.MAN_CODE`,
   `PRICELISTDETAILS.PRODCODE`, `PRICELISTDETAILS.MAN_CODE`
   (schema_summary_anonymised.md:62,69).
4. Stored logic — anonymised trigger/procedure names and summaries (declared
   counts 5/16 and 1/12, schema_summary_anonymised.md:15-18) to confirm
   application-level linkage (schema_summary_anonymised.md:62).
5. Stock classification — confirm null vs zero `QTY_IN_STOCK` semantics and the
   stock-controlled vs catalogue-only distinction (schema_summary_anonymised.md:71;
   README.md §"Unresolved business decisions and gaps" bullet "Stock classification:").
6. Pricing behaviour — representative golden examples verified against legacy for
   discount ratings, customer-product/customer-category exceptions, processing
   discounts, discount flags, minimum-price semantics and rounding; numeric
   precision profile; `SUPCOST` vs `COST_PRICE` reconciliation meaning
   (schema_summary_anonymised.md:69-75;
   README.md §"Unresolved business decisions and gaps" bullets "Pricing precision
   and rounding" and "Discount precedence and semantics").
7. Document-type behaviour — quote prefix handling and expiry candidate
   verification; VAT-exempt ticket handling (schema_summary_anonymised.md:67;
   README.md §"Unresolved business decisions and gaps" bullets "Quote expiry of
   30 days" and "VAT rules").
8. Workflow and Sage discovery — actual business workflow analysis, ODBC vs
   manual-batch route, sync cadence, reconciliation and field mappings
   (README.md §"Unresolved business decisions and gaps" bullets "Sage 50
   integration" and "Legacy workflow and Firebird discovery").

Unresolved decisions carried from README.md §"Unresolved business decisions and
gaps" bullets "Pricing precision and rounding", "Discount precedence and
semantics", "Stock classification", "VAT rules", "Sage 50 integration",
"Legacy workflow and Firebird discovery" and "Quote expiry of 30 days". None
fixed from schema identifiers.

## Verification boundaries

Node 24 checks validate concept metadata and fixture structure only
(README.md §"Verification evidence and boundaries" prose "Node 24 built-in test
discovery checks"); a zero-test result is not coverage evidence. Python/pytest
and isolated PostgreSQL 18 evidence remain mandatory for production-stack acceptance
and are not claimed here.

Concept contribution: `knowledge/legacy.json` links `core` and declares requirement keys `legacy` and `catalogue` (both accepted in `tools/concept.mjs`).
