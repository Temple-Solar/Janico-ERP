# Sage 50 integration discovery (M0)

Scope: map the accounts operator and Windows Sage 50 LAN boundary, compare supported manual import
routes with the legacy ODBC route, and record what evidence each flow needs. This document is
discovery evidence only: it defines no connector, no file format, no accounting rule and no
credential handling. Evidence labels follow the README convention (`observed`, `reported`,
`proposed`, `unknown`).

## 1. Boundary map

- Observed (brief): the ERP server and PostgreSQL run on-site on Linux; Sage 50 Accounts (UK, GBP,
  VAT) runs on a Windows host on the same local network, reachable through a Windows file share
  path. The legacy ERP reaches Sage through ODBC today (brief), but the ODBC driver, DSN, Windows
  service account, host name, share path and network port are not supplied in this repository.
- Observed (role): a single accounts operator ("the lady who does accounts") manually clicks
  imports on the Windows side. Proposed authority: Sage 50 remains the accounting and VAT record
  authority; the ERP is the operational authority for quotes, orders, deliveries and stock
  movements. The two authorities overlap only for invoice/credit documents, credit balances and
  stock adjustments, and reconciliation is required where they do.
- Proposed boundary constraint: the Linux ERP never writes directly into Sage data files. All
  traffic crosses the LAN boundary via either (a) a manual batch export/import executed by the
  accounts operator inside Sage, or (b) the existing ODBC endpoint exposed by the Windows host.
  Which route is approved is `unknown` until the operator confirms.
- Deployment and isolation choices are deferred: no firewall rules, service accounts, Tailscale
  usage or network policy are approved by this document.

## 2. Legacy evidence relevant to Sage

Observed schema identifiers (from `schema_summary_anonymised.md`; aggregate statistics only):

- `TADATA.CUSTOMERS.SAGE_CUSTOMER` — INTEGER, 3.1% null, 2 distinct values. Reported meaning:
  link between an ERP account and a Sage customer record; the mapping direction and whether it is
  maintained by hand are `unknown`.
- `TADATA.CUSTOMERS.ACCOUNT_REF`, `DEF_TAX_CODE`, `VATCODE`, `OVERRIDE_TAX_CODE`, `CREDIT_LIMIT`,
  `BALANCE`, `ACCOUNT_ON_HOLD`, `TERMS` — candidate identifiers for account mapping, tax codes and
  credit limits. Their use by Sage is `unknown`.
- `TADATA.INVOICE.INVOICENUMBER` with prefix `INV`, `INVOICETYPE = INVOICE`, `CASHCUSTOMER = 0`,
  and `TRANSDATE` as the business date (`INVDATE` 100% null). `INVOICEDETAILS` carries
  `TRANSID`, `LINEID`, `EXVAT`, `INCVAT`, `PRICE`, `DISC`, `DISCRATE`, `SUPCOST`, `STOCKCODE`,
  `MAN_CODE`, `CANCEL_ITEM`.
- `TADATA.TRANSMODS` edit/modification audit (`MODIFIEDBY`, `DATEMODIFIED`, `TRANSMID`); `ACTION`
  and `INVOICENUMBER` are 100% null. Reported purpose is audit history, not a Sage export.
- `TADATA.USERS` permission flags include discount and price override flags; values deliberately
  omitted from the summary.
- Cross-database linkage between TADATA (`INVOICEDETAILS.STOCKCODE`/`MAN_CODE`) and STOCKDB
  (`PRICELISTDETAILS.PRODCODE`) has no declared foreign keys; it is semantic at application level.

Caution: null percentages and distinct counts do not establish business rules (README, §3 caveat).
No column above proves a Sage field name, Sage tax code or Sage import layout.

Unknown legacy facts still required:

- Which ODBC driver, Sage version (e.g. Sage 50 Accounts UK release) and ODBC path the legacy ERP
  used, and whether that endpoint is still authorised for the successor.
- Sage customer identifier field and whether `SAGE_CUSTOMER` populates a Sage account number.
- Sage tax codes and how `DEF_TAX_CODE` / `VATCODE` / `OVERRIDE_TAX_CODE` and VAT-exempt tickets
  map to them.
- Sage invoice/credit numbering conventions and whether `INVOICENUMBER` maps one-to-one.
- Whether legacy Sage import was transactional, CSV, or another supported Sage import facility;
  no format is assumed here.

## 3. Manual import route comparison (proposed vs supported)

This table separates what the brief proposes from what Sage supports. Sage 50 capabilities below
are marked `unknown` unless the operator supplies documented evidence from the installed version;
no Sage API, file layout or feature name is assumed.

| Flow | Direction | Authority | Identifiers used | Tax codes | Sample evidence required before approval |
|---|---|---|---|---|---|
| Daily invoices | ERP → Sage (manual batch), operator clicks import | Sage is accounting authority; ERP issues immutable invoice snapshot | ERP `INVOICE.TRANSID` + `INVOICENUMBER` prefix `INV`; `ACCOUNT_REF` → `SAGE_CUSTOMER`; line `STOCKCODE`/`MAN_CODE` + `PRODCODE` | ERP VAT code on invoice/line; Sage tax code mapping unknown | Redacted Sage import screen and export sample for the installed version; accepted-row receipt; one invoice snapshot and its Sage counterpart with matching totals; VAT-exempt ticket example |
| Daily credit notes | ERP → Sage (manual batch) | Sage authority; ERP supplies credit-note snapshot | ERP credit-note document id and account ref | ERP credit VAT handling; Sage credit-note tax mapping unknown | Redacted credit-note import sample showing accepted rows and total; VAT-exempt credit if applicable |
| Credit limits / balances | Derived from Sage balances; ERP consumes for credit control | Sage authoritative for balances; ERP applies credit-limit policy | `CUSTOMERS.ACCOUNT_REF`, `SAGE_CUSTOMER`, `CREDIT_LIMIT`, `BALANCE` | Not applicable to balance transfer | Sage balance export/statement per account and reconciliation of ERP credit limit versus Sage balance |
| Stock adjustments | ERP → Sage (or Sage posting of ERP movement), reason-bearing ledger entries | Joint: ERP stock ledger is operational authority; Sage stock value is accounting authority | ERP movement id, `PRODCODE`/`MAN_CODE`, movement reason, reversal reference | VAT treatment of valuation unknown | Sage stock-adjustment posting sample per installed version, accepted-row evidence, date-effect on valuation |
| Optional P&L stock sync | Triggered occasionally by operator before P&L | Sage authority for valuation | ERP stock ledger totals and Sage stock valuation per `PRODCODE` | P&L VAT treatment unknown | Redacted Sage stock valuation report and reconciliation control totals |

Supported Sage import facilities (file-based transaction import, adjustment import, invoice/credit
import or ODBC write) are `unknown` until the operator confirms the installed Sage 50 Accounts
version and the feature list available to it. The manual-click route is the operator-confirmed
constraint; ODBC remains a candidate for comparison only.

## 4. ODBC versus manual import — discovery comparison

- Observed: the legacy ERP used ODBC (brief); no ODBC driver name, version, DSN or Sage ODBC
  endpoint version is in this repository.
- Proposed: for the successor, compare (a) manual batch import clicked by the accounts operator
  and (b) ODBC endpoint from the Windows host. Decision criteria include: Sage-supported import
  surface for the installed version, whether Sage supports transactional invoice/credit imports,
  whether adjustments can be imported, how rejected rows are surfaced, audit rounding behaviour,
  and whether ODBC write authority is acceptable to the accounts operator.
- Unknown: which route the operator prefers; whether Sage 50 Accounts UK edition exposes both;
  whether ODBC writes are audited by Sage; whether ODBC from a Linux host is supported without
  installing Windows-side middleware.

## 5. Reconciliation and retry questions (acceptance)

The following unresolved questions must be answered before any connector work:

1. Daily invoices and credits: what makes an import accepted vs rejected row-by-row; what receipt
   does Sage surface (accepted count, rejected lines, error codes); how does the ERP record a
   partial batch rejection and retry only rejected rows without duplicating accepted rows?
2. Credit limits and balances: what is the refresh cadence, which column is authoritative, and how
   is a divergent ERP credit limit reconciled against a Sage balance? Are credit notes reflected
   before credit limits are recomputed?
3. Stock adjustments: what reason codes are Sage-acceptable; what happens when an adjusted line is
   rejected; how are reversals represented; how is negative or absent stock treated when ERP stock
   control status is unknown (null stock must not equal zero stock)?
4. Optional P&L stock sync: what totals must reconcile, who verifies them, and how is a failed or
   partial sync retried without double-counting valuation movements?
5. Retry/retention: what is the retry window, idempotency key (ERP snapshot id + revision),
   deduplication rule, operator notification, and reconciliation report for unmatched rows?
6. Authority conflicts: who resolves an invoice whose Sage total differs from the ERP snapshot;
   does the ERP snapshot stay immutable and how is the discrepancy recorded in audit?

## 6. Sample evidence checklist (redacted only)

- Sage 50 Accounts edition, build and ODBC endpoint version.
- Screenshot or description of the operator-clicked import for invoices, credits and stock
  adjustments (no customer names or account codes).
- One redacted accepted-row receipt per flow and one rejected-row example with Sage error text.
- Sage balance/credit reconciliation report sample and the matching ERP account aggregate.
- Sage stock valuation report sample for P&L sync, with control totals.
- Confirmed tax code mapping table (Sage code ↔ ERP code), including VAT-exempt tickets.
- Confirmed account identifier mapping (ERP `ACCOUNT_REF` ↔ Sage customer code ↔
  `SAGE_CUSTOMER` usage).
- Confirmed customer-product/customer-category discount precedence if Sage is affected by price
  or discount overrides (pricing discovery workstream owns that evidence).

## 7. Explicit gaps and unresolved decisions

- Whether ODBC or manual import is approved (both are proposals here).
- Sage version and supported import surface are unknown.
- Tax-code mapping and VAT-exempt handling are unknown.
- Credit limit and balance refresh cadence, direction and reconciliation owner are unknown.
- Stock adjustment acceptance rules, reason-code vocabulary and reversal semantics are unknown.
- P&L stock sync triggers, control totals and reconciliation owner are unknown.
- Identifier mapping between ERP documents/products/accounts and Sage records is unknown.
- Rounding agreement between ERP six-decimal proposal and Sage is unverified (internal unit costs
  and calculated unit prices scales are proposed, not finalised).
