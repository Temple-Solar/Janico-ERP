# M0.2 Workflow walkthrough map

Discovery only. This map separates statements supplied by the operator (**reported**), schema facts (**observed**), successor design intent (**proposed**) and gaps (**unknown**). No interview, legacy runtime probe or Sage round-trip has been performed. Nothing here approves M1 or asserts a definitive legacy lifecycle from schema identifiers or aggregate statistics.

Labels follow `README.md`: **observed** = schema identifiers/declared constraints/aggregate metadata from `schema_summary_anonymised.md` §§1–3 (which documents two Firebird copies without declared cross-file foreign keys; its reported semantics are not independent behavioural proof); **reported** = operator or legacy-document descriptions; **proposed** = successor design awaiting approval; **unknown** = missing evidence or unresolved decision.

Operator-reported candidates carried forward: GBP VAT with VAT-exempt tickets permitted; quote expiry 30 days; override below minimum price requires manager credentials; all overrides accountable to actor with reason; all stock adjustments carry reasons; partial delivery and partial invoice allowed; random small category counts assigned regularly; CSV price lists by email with layout changes expected; Sage 50 manual import by the accounts lady; admin/manager/staff roles only.

## Swimlane table

"Stated practice" records only what the supplied evidence says; absence of a statement is shown explicitly. "Desired behaviour" is proposed successor intent, not verified legacy behaviour. No lifecycle status codes are asserted anywhere below.

| Lane | Stated practice (label) | Desired behaviour (proposed) | Actors and handoffs | Missing staff observations / unresolved events |
|---|---|---|---|---|
| Quote | Operator states quote expiry 30 days (reported). Document prefix families share the `INVOICE` table (observed schema identifier only, not behaviour). No operator-stated quoting handoff. | Draft priced by catalogue/discount engine; issued quote is an immutable snapshot; 30-day expiry enforced by durable retryable job that emits an audit event instead of silently mutating the quote; VAT-exempt ticket carries explicit tax context; expired quote must be reissued/reconfirmed before conversion. | Staff drafts → pricing engine prices lines → Staff issues → customer receives document via outbound SMTP; Manager handles exceptions. | Who records customer acceptance and how; whether expiry is automatic or manual; how a revised quote supersedes an issued quote; whether expiry blocks conversion; who sends email; which tax codes select a VAT-exempt ticket. |
| Override | `USERS` stores permission flags including discount/price override flags (observed aggregates). `TRANSMODS` edit log exists with `ACTION` and `INVOICENUMBER` 100% null in this copy (observed aggregates). No operator-stated override handoff besides accountability and manager credential. | Every override persists actor, timestamp, document, line, before/after value and reason; append-only audit written in the same transaction as the change; override below minimum price requires manager credential; approval bound to actor, document and pricing context and invalidated on pricing rule-set revision including newly inserted rules. | Staff triggers override → Manager approves below-minimum override → Admin assigns capability permissions. | Which roles currently hold override flags; how minimum price is derived today; precedence across customer, item, category and customer-item discounts; rounding; concurrent override conflict handling; how manager credential is presented and verified. |
| Expiry | Only operator-reported 30-day quote expiry; no confirmed legacy expiry behaviour. | Expiry is a guarded lifecycle transition producing an immutable audit event plus notification to the owning staff member; expired documents remain immutable snapshots; background job is retryable and deduplicated. | System background job → owning staff member notified to reissue/reprice. | Whether legacy quotes auto-expire; grace periods; required recipients of expiry notice; whether expiry applies to document types other than quotes. |
| Order (sales order) | Document prefix families share `INVOICE`; `TRANSCONTROL` document types exist (observed schema identifiers). No operator-stated ordering process or approval gate. | Order draft created from an accepted quote or direct entry; guarded lifecycle transitions with explicit order confirmation; stock reservation respects stock-controlled versus catalogue-only classification; VAT-exempt context carried on the order; credit-limit check timing recorded as an explicit rule. | Staff enters order → Manager approves held/credit-limited accounts → customer confirmation handoff. | Whether orders always originate from quotes; account-on-hold gate; authorised approvers per document type; whether credit-limit checks occur at order or invoice; how a direct order without quote is priced. |
| Partial delivery / billing | `DELIVERY_MANIFEST`, `DELIVERY_ENTRY`, `DELIVERY_ITEM` exist with delivered/printed flags; `DELIVERY_ITEM` references `TRANSREF`/`INVNO` (observed schema identifiers; row counts are aggregates only). Partial delivery and partial invoice allowed (reported). | Delivery events and billing events are separate handoffs; each issued document line snapshots at issue time; billing eligibility is an explicit rule — partial shipment does not prove when invoicing is allowed; VAT-exempt handled per line. | Warehouse staff records delivery → Staff invoices eligible lines → accounts lady imports invoices to Sage daily. | Whether invoicing can precede delivery; which event authorises invoicing; how cancelled lines interact with delivered lines; whether delivery confirmation gates billing; reconciliation of delivery lines to invoiced lines. |
| Credits (credit notes and cancellations) | `INVOICEDETAILS.CANCEL_ITEM` distinguishes active/cancelled lines (observed aggregates); credit prefixes share `INVOICE` (observed schema identifier). Credit notes sync daily to Sage (reported). | Cancellation never mutates an issued snapshot; a credit note is a new document with its own immutable snapshot; credit notes sync to Sage with reconciliation batch; credit-limit effects refreshed after sync; manager approval recorded against the credit. | Staff requests cancellation → Manager authorises credit → accounts lady imports credit notes to Sage. | Who authorises credit notes; partial versus full credit policy; whether cancelled lines reverse stock movements; credit-note numbering; how credit notes reconcile to Sage credit limits. |
| Purchasing (supplier orders, price-list ingestion) | `SUPPLIER_ORDER`/`SUPPLIER_DETAILS` foreign key declared (observed schema identifier). Price lists arrive as CSV by email with list price and discount; supplier layout changes expected (reported). | Supplier order draft to issued immutable snapshot; price-list ingestion records source file, supplier, layout version and checksum; layout change quarantined via agent-in-the-loop anomaly detection; staff review before ingestion; purchase invoice and resulting stock adjustments require reasons. | Staff creates supplier order → Supplier emails CSV → ingestion agent flags layout anomaly → Staff/Manager approves quarantined list → accounts lady syncs invoices. | How supplier CSVs are opened and applied today; who detects layout changes; approval route for a new layout; purchase invoice reconciliation to Sage; whether supplier orders sync to Sage; how supplier order lines map to received stock. |
| Stock (inventory ledger, adjustments, counts) | `PRICELISTDETAILS.QTY_IN_STOCK` is 94.0% null in this copy (observed aggregate); null stock must not be equated with zero (unknown). No bin locations, no serial numbers (reported). Random category counts assigned regularly to a random staff member; every adjustment requires a reason (reported). Expired stock exists, e.g. lithium-battery smoke alarms (reported). | Append-only stock movement ledger; every adjustment carries actor and reason; reversals are explicit movements; small random category counts assigned on a regular schedule to a random staff member; stock-controlled versus catalogue-only stored separately with unknown control status distinct from zero; occasional stock sync to Sage for P&L reconciled as a batch. | Staff performs assigned count → Manager approves adjustment → Admin reviews ledger; accounts lady triggers occasional stock sync. | How adjustments are justified today; which products are stock-controlled versus catalogue-only; disposition of expired stock; how count results reconcile to Sage stock sync; representation of unknown stock status. |

## Actors and handoffs (summary)

- Staff: quote drafts, order entry, delivery recording, assigned counts, override requests.
- Manager: below-minimum override approval, credit-note authorisation, quarantined price-list approval, stock adjustment approval.
- Admin: capability assignment, ledger and audit review.
- Accounts lady (outside the system): manual Sage 50 import of invoices, credit notes and occasional stock batches; reconciliation output unresolved.
- Supplier: emails CSV price lists; delivers goods.
- Customer: receives issued documents; acceptance/confirmation handoff unresolved.
- System/agent: expiry job, price-list ingestion anomaly detection, Sage reconciliation batch.

Handoffs listed above are proposed handoffs or operator statements; none is verified against actual staff practice.

## Redacted walkthrough requests

Requests use bracketed placeholders; no real names, account codes, product codes or document numbers are recorded. These are discovery asks, not performed observations.

1. Observe [STAFF_ROLE] creating a quote for [CUSTOMER] from [PRODUCT_CATEGORY]: capture document prefix, expiry handling, VAT selection including VAT-exempt ticket, and who confirms acceptance.
2. Observe [STAFF_ROLE] applying a discount override on [DOCUMENT]: capture actor, reason, affected line, and whether [MANAGER_ROLE] approval precedes issue.
3. Observe approval of a below-minimum-price override for [CUSTOMER_ITEM]: capture credential/approval handoff and whether pricing rule revisions invalidate an existing approval.
4. Observe order conversion from [QUOTE_REF] and capture whether order entry exists without a quote.
5. Observe partial delivery of [ORDER_REF]: capture delivery event, billing event, and whether billing can occur before delivery.
6. Observe cancellation and credit-note flow for [INVOICE_REF]: capture approval actor, snapshot handling and Sage import step.
7. Observe purchase CSV price-list receipt from [SUPPLIER]: capture who opens it, how a layout change is noticed, and quarantine approval.
8. Observe stock adjustment and random count assignment for [CATEGORY]: capture reason recording, reversal handling and occasional Sage stock sync trigger.
9. Observe daily Sage import session by the accounts lady: capture invoice/credit-note batch reconciliation output and how credit limits are refreshed.
10. Observe expired stock such as lithium-battery smoke alarms: capture expiry disposition and adjustment reason.

## Unresolved events (must not be assumed)

- Ordering versus quote-conversion authority; account-on-hold gate.
- Whether delivery authorises invoicing; partial shipment does not establish invoicing permission.
- Credit authorisation and partial-credit semantics.
- Price-list layout-change approval route and supplier layout versioning.
- Stock-controlled classification; null versus zero stock; expired stock disposition.
- VAT-exempt tax-code path and default GBP VAT rate application.
- Sage round-trip reconciliation for invoices, credit notes and stock batches; ODBC versus manual-batch route choice.
- Rounding and discount precedence affecting every lane.
- Numeric precision profiling of legacy DECIMAL/DOUBLE columns before storage scales are fixed (six decimals proposed only).

## Requirement traceability

`knowledge/flows.json` declares requirement key `workflow` (accepted in `tools/concept.mjs`) and links to `core`. `knowledge/walkthrough-register.json` links to `flows` and tracks the ten-row evidence register W01–W10.

## Evidence boundaries

- **observed**: schema identifiers, declared foreign keys, null percentages and distinct counts from `schema_summary_anonymised.md` §§1–3; two Firebird copies without declared cross-file foreign keys; aggregate counts do not establish workflow behaviour.
- **reported**: operator brief statements listed above; legacy-documented table purposes are descriptions only.
- **proposed**: successor design intent requiring M1 approval.
- **unknown**: every observation not yet supplied by staff.
- Not performed: interviews, legacy runtime probing, Sage ODBC/file route decision, numeric precision profiling, stock classification confirmation.
- Verification boundary: Forge runs Node 24 metadata/projection checks only; Python/pytest and isolated PostgreSQL 18 evidence remain mandatory for production stack acceptance and are not claimed here.
