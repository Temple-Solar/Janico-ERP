# Anonymised Schema Summary — TA ERP Databases

Generated: 2026-12-20 02:47 UTC

Sources inspected (local copies, read-only):
- `/home/temple/TA/data/TADATA.FDB` — 873,234,432 bytes
- `/home/temple/TA/data/STOCKDB.FDB` — 61,644,800 bytes

Engine: Firebird 2.5.9 embedded engine via `fdb` 2.0.4 (`fb_library_name=/opt/firebird/lib/libfbembed.so`). Both files opened read-only; the live production files were not queried.

Anonymisation note: this document contains schema identifiers and aggregate metadata only (row counts, null percentages, distinct counts, constraint names). No literal row values, customer names, account codes, addresses, emails, bank details or other personal data are included.

## 1. Inventory overview

| Database | User tables | Populated tables | Empty tables | Total user rows | Total user columns | Views | Triggers | Procedures |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| TADATA.FDB | 66 | 28 | 38 | 1,612,981 | 1,198 | 0 | 5 | 16 |
| STOCKDB.FDB | 21 | 14 | 7 | 236,297 | 306 | 0 | 1 | 12 |

TADATA.FDB is the operational ERP database: customers/suppliers, transaction headers and lines, payments, delivery, job status, audit/modification logs, users/permissions and global settings.

STOCKDB.FDB is the product catalogue and pricing/discount reference database: price-list headers and categories, product master (cost/sell prices, stock metadata), subcategory taxonomy and discount-rule tables.

No views are defined in either database (both report 0 user views).

## 2. Declared relationships (PK/FK)

### TADATA relationships

- `CONTACTS.(ACCOUNT_REF)` → `CUSTOMERS.(ACCOUNT_REF)`
- `DELIVERY_ENTRY.(RSID)` → `DELIVERY_MANIFEST.(RSID)`
- `DELIVERY_ITEM.(RSID,CUSTOMER)` → `DELIVERY_ENTRY.(RSID,CUSTOMER)`
- `INVOICEDETAILS.(TRANSID)` → `INVOICE.(TRANSID)`
- `JOBCOM.(TRANSID)` → `INVOICE.(TRANSID)`
- `JOB_STATUS_HISTORY.(TRANSID)` → `INVOICE.(TRANSID)`
- `MAPDETAILS.(MAPNAME)` → `FIELDMAPTABLE.(MAPNAME)`
- `PROCINVITEM.(LINEID)` → `INVOICEDETAILS.(LINEID)`
- `SPECIFIC_PERMISSIONS.(DOCUMENT_TYPE)` → `TRANSCONTROL.(TRANSTYPE)`
- `SUPPLIER_CONTACTS.(ACCOUNT_REF)` → `SUPPLIERS.(ACCOUNT_REF)`
- `SUPPLIER_DETAILS.(SUPPLIER_ORDERID)` → `SUPPLIER_ORDER.(SUPPLIER_ORDERID)`
- `TRANSMODS.(TRANSID)` → `INVOICE.(TRANSID)`
- `TRANS_PAYMENTS.(TRANSID)` → `INVOICE.(TRANSID)`

Primary keys: `INVOICE.TRANSID`, `INVOICEDETAILS.LINEID`, `TRANSMODS.MID`, `TRANS_PAYMENTS.PID`, `CUSTOMERS.ACCOUNT_REF`, `SUPPLIERS.ACCOUNT_REF`, `TRANSCONTROL.TRANSTYPE`, `USERS.USERID`, `CONTACTS.(CONTACTNAME,ACCOUNT_REF)`, `SUPPLIER_CONTACTS.(CONTACTNAME,ACCOUNT_REF)`, `SPECIFIC_PERMISSIONS.(USERID,DOCUMENT_TYPE)`.

### STOCKDB relationships

- `DISCOUNT_MAPPINGS.(DISCCAT)` → `DISCOUNTRATINGS.(DISCCAT)`
- `GLASSOPS.(GLASSOPCAT)` → `GLASSOPCATAGORIES.(GLASSOPCAT)`
- `PRICELIST.(PRICELISTCATAGORY)` → `PRICELISTCATAGORIES.(PRICELISTCATAGORY)`
- `PRICELISTDETAILS.(SUBCATAGORYID)` → `PRICELISTSUBCATAGORIES.(SUBCATAGORYID)`
- `PRICELISTSUBCATAGORIES.(PRICELISTID)` → `PRICELIST.(PRICELISTID)`
- `PROCITEMDISCOUNTS.(DISCCAT)` → `DISCOUNTRATINGS.(DISCCAT)`
- `SPECIAL_RATES.(PRODCODE)` → `PRICELISTDETAILS.(PRODCODE)`
- `STOCKITEMDISCOUNTS.(DISCCAT)` → `DISCOUNTRATINGS.(DISCCAT)`
- `STOCK_CAT_DISC.(CATID)` → `PRICELISTSUBCATAGORIES.(SUBCATAGORYID)`
- `SUBCATFILTERS.(SUBCATAGORYID)` → `PRICELISTSUBCATAGORIES.(SUBCATAGORYID)`
- `S_CAT_SPECIAL_DISCOUNTS.(CATID)` → `PRICELISTSUBCATAGORIES.(SUBCATAGORYID)`

Primary keys: `PRICELISTDETAILS.PRODCODE`, `PRICELISTSUBCATAGORIES.SUBCATAGORYID`, `PRICELIST.PRICELISTID`, `PRICELISTCATAGORIES.PRICELISTCATAGORY`, `DISCOUNTRATINGS.DISCCAT`.

Cross-database linkage: there are **no declared foreign keys spanning the two files**. Operational line items (`INVOICEDETAILS`) carry `STOCKCODE`/`MAN_CODE` and `SUPCOST`; the catalogue (`PRICELISTDETAILS`) carries `PRODCODE`/`MAN_CODE`, `EXVAT`, `COST_PRICE` and `PRICELASTCHANGED`. Any linkage between them is semantic/application-level, not schema-enforced.

## 3. Verified business semantics and caveats

- `INVOICE.TRANSID` joins to `INVOICEDETAILS.TRANSID`; `TRANSMODS.TRANSID`, `TRANS_PAYMENTS.TRANSID`, `JOBCOM.TRANSID` and `JOB_STATUS_HISTORY.TRANSID` also join to `INVOICE.TRANSID`.
- All document types share `INVOICE`; account invoices use `INVOICENUMBER` prefix `INV` with `INVOICETYPE = INVOICE` and `CASHCUSTOMER` = 0. Other prefixes (cash, credits, quotes, supplier orders) share the same table.
- Business date for margin/reporting is `INVOICE.TRANSDATE`; `INVOICE.INVDATE` is unpopulated (100% null) in this copy.
- On `INVOICEDETAILS`: `EXVAT` equals `CALCULATED_PRICE` (net line total after discount); `INCVAT = EXVAT × VAT rate`; `PRICE` is gross/unit list price; `DISC` is currency discount, not a percentage; `DISCRATE` is sparse (16.3% null) and does not reconcile with `DISC`; `SUPCOST` is supplier cost per unit (line cost = `SUPCOST × QTY`); item identity is `COALESCE(MAN_CODE, STOCKCODE)`.
- `INVOICEDETAILS.CANCEL_ITEM` distinguishes active/cancelled lines (0 active in reporting filters); `DATECREATED` has unreliable/future dates and should not be used as the business date.
- On STOCKDB `PRICELISTDETAILS`: `COST_PRICE` is the maintained system cost and `EXVAT` is the gross sell list; `MINIMUM_SALE_PRICE`, `DISCRATE` and `TRADE` are 100% null in this copy; `PRICELASTCHANGED` is 18.5% null; `QTY_IN_STOCK` is 94.0% null. `PRODCODE` is the primary key; `SUBCATAGORYID` links to `PRICELISTSUBCATAGORIES`.
- `TRANSMODS` is the edit/modification audit log (`MODIFIEDBY`, `DATEMODIFIED`, `TIMEMODIFIED`, `LINEDESCRIPTION` populated; `ACTION` and `INVOICENUMBER` are 100% null in this copy).
- `TRANS_PAYMENTS` records payments/allocations; `DATE_ALLOCATED` is 100% null, while `PAYMENT_DATE` is populated.
- `USERS` stores permission flags (including discount/price override flags) and password fields; values are deliberately not shown here.
- Discount tables in STOCKDB are split across category, item and account special-discount tables; `TARGETPRICE`, `MODIFIEDBY` and `LASTMODIFIED` are largely empty across these tables.

## 4. Detailed active-table schema — TADATA.FDB

### TADATA.AR

- Rows: 13 · Columns: 2
- Constraints: PK: DOCTYPE
- Purpose: Document/report template definitions (DOCTYPE key, REPORT).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `DOCTYPE` — VARCHAR(30), NOT NULL, null=0.0%, distinct=13
- `REPORT` — TEXT BLOB, null=0.0%, distinct=13

### TADATA.AUDIT_HEADER

- Rows: 25,256 · Columns: 76
- Constraints: PK: none declared
- Purpose: Financial/aged-balance audit header ledger (transaction type, account ref, gross amount, paid/deleted flags, aged buckets).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `TRAN_NUMBER` — INTEGER, null=0.0%, distinct=25256
- `ITEM_COUNT` — INTEGER, EMPTY (100% null)
- `T_TYPE` — VARCHAR(2), null=0.0%, distinct=3
- `T_DATE` — DATE, null=0.0%, distinct=1753
- `ACCOUNT_REF` — VARCHAR(8), null=0.0%, distinct=334
- `SALES_PURCHASE_REF` — VARCHAR(8), EMPTY (100% null)
- `BANK_CODE` — VARCHAR(8), EMPTY (100% null)
- `BANK_NAME` — VARCHAR(60), EMPTY (100% null)
- `INV_REF` — VARCHAR(30), EMPTY (100% null)
- `INV_REF_NUMERIC` — INTEGER, EMPTY (100% null)
- `USER_NAME` — VARCHAR(32), EMPTY (100% null)
- `DETAILS` — VARCHAR(60), null=0.0%, distinct=24808
- `DUE_DATE` — DATE, EMPTY (100% null)
- `LAST_CHARGE_DATE` — DATE, EMPTY (100% null)
- `FINANCE_CHARGE` — DECIMAL, EMPTY (100% null)
- `INTEREST_RATE` — DOUBLE, EMPTY (100% null)
- `ELECTRONIC_TRANS` — DECIMAL, EMPTY (100% null)
- `DISPUTED` — DECIMAL, EMPTY (100% null)
- `PAID_FLAG` — VARCHAR(1), null=0.0%, distinct=2
- `PAID_STATUS` — VARCHAR(2), EMPTY (100% null)
- `DELETED_FLAG` — DECIMAL, null=0.0%, distinct=2
- `DATE_FLAG` — DECIMAL, EMPTY (100% null)
- `DATE_BF` — DATE, EMPTY (100% null)
- `DATE_FROM` — DATE, EMPTY (100% null)
- `DATE_TO` — DATE, EMPTY (100% null)
- `NET_AMOUNT` — DOUBLE, EMPTY (100% null)
- `TAX_AMOUNT` — DOUBLE, EMPTY (100% null)
- `GROSS_AMOUNT` — DOUBLE, null=0.0%, distinct=14513
- `BANK_AMOUNT` — DOUBLE, EMPTY (100% null)
- `AMOUNT_PAID` — DOUBLE, EMPTY (100% null)
- `PAYMENT` — DOUBLE, EMPTY (100% null)
- `OUTSTANDING` — DOUBLE, null=0.0%, distinct=879
- `FOREIGN_NET_AMOUNT` — DOUBLE, EMPTY (100% null)
- `FOREIGN_TAX_AMOUNT` — DOUBLE, EMPTY (100% null)
- `FOREIGN_GROSS_AMOUNT` — DOUBLE, EMPTY (100% null)
- `FOREIGN_AMOUNT_PAID` — DOUBLE, EMPTY (100% null)
- `FOREIGN_BANK_AMOUNT` — DOUBLE, EMPTY (100% null)
- `CURRENCY` — DECIMAL, EMPTY (100% null)
- `CURRENCY_TYPE` — DECIMAL, EMPTY (100% null)
- `EURO_GROSS` — DOUBLE, EMPTY (100% null)
- `EURO_RATE` — DOUBLE, EMPTY (100% null)
- `FOREIGN_RATE` — DOUBLE, EMPTY (100% null)
- `AGED_BALANCE` — DOUBLE, EMPTY (100% null)
- `AGED_FUTURE` — DOUBLE, EMPTY (100% null)
- `AGED_CURRENT` — DOUBLE, EMPTY (100% null)
- `AGED_30` — DOUBLE, EMPTY (100% null)
- `AGED_60` — DOUBLE, EMPTY (100% null)
- `AGED_90` — DOUBLE, EMPTY (100% null)
- `AGED_OLDER` — DOUBLE, EMPTY (100% null)
- `AGED_CUM_CURRENT` — DOUBLE, EMPTY (100% null)
- `AGED_CUM_30` — DOUBLE, EMPTY (100% null)
- `AGED_CUM_60` — DOUBLE, EMPTY (100% null)
- `AGED_CUM_90` — DOUBLE, EMPTY (100% null)
- `FOREIGN_AGED_BALANCE` — DOUBLE, EMPTY (100% null)
- `FOREIGN_AGED_FUTURE` — DOUBLE, EMPTY (100% null)
- `FOREIGN_AGED_CURRENT` — DOUBLE, EMPTY (100% null)
- `FOREIGN_AGED_30` — DOUBLE, EMPTY (100% null)
- `FOREIGN_AGED_60` — DOUBLE, EMPTY (100% null)
- `FOREIGN_AGED_90` — DOUBLE, EMPTY (100% null)
- `FOREIGN_AGED_OLDER` — DOUBLE, EMPTY (100% null)
- `FOREIGN_AGED_CUM_CURRENT` — DOUBLE, EMPTY (100% null)
- `FOREIGN_AGED_CUM_30` — DOUBLE, EMPTY (100% null)
- `FOREIGN_AGED_CUM_60` — DOUBLE, EMPTY (100% null)
- `FOREIGN_AGED_CUM_90` — DOUBLE, EMPTY (100% null)
- `BANK_FLAG` — VARCHAR(1), EMPTY (100% null)
- `HEADER_NUMBER` — INTEGER, EMPTY (100% null)
- `DATE_ENTERED` — DATE, EMPTY (100% null)
- `DATE_BANK_RECONCILED` — DATE, EMPTY (100% null)
- `CIS_RECONCILED` — DECIMAL, EMPTY (100% null)
- `SPS_REF` — VARCHAR(40), EMPTY (100% null)
- `DEPOSIT_DATE` — DATE, EMPTY (100% null)
- `DEPOSIT_FLAG` — VARCHAR(1), EMPTY (100% null)
- `RECURRING_ENTRY_ID` — INTEGER, EMPTY (100% null)
- `RECORD_CREATE_DATE` — DATE, EMPTY (100% null)
- `RECORD_MODIFY_DATE` — DATE, EMPTY (100% null)
- `RECORD_DELETED` — DECIMAL, EMPTY (100% null)

### TADATA.CONTACTS

- Rows: 8 · Columns: 4
- Constraints: PK: CONTACTNAME, ACCOUNT_REF | FK: (ACCOUNT_REF) → CUSTOMERS.(ACCOUNT_REF)
- Purpose: Customer contact records linked to CUSTOMERS.ACCOUNT_REF.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `ACCOUNT_REF` — VARCHAR(10), NOT NULL, null=0.0%, distinct=7
- `CONTACTNAME` — VARCHAR(30), NOT NULL, null=0.0%, distinct=8
- `CONTACT_EMAIL` — VARCHAR(200), null=12.5%, distinct=7
- `CONTACT_TEL` — VARCHAR(25), null=87.5%, distinct=1

### TADATA.CUSTNOTES

- Rows: 3 · Columns: 4
- Constraints: PK: none declared
- Purpose: Free-text customer notes.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `ID` — INTEGER, EMPTY (100% null)
- `SNACCOUNT` — VARCHAR(8), null=0.0%, distinct=1
- `NOTEDATE` — TIMESTAMP, null=0.0%, distinct=3
- `NOTES` — TEXT BLOB, null=0.0%, distinct=3

### TADATA.CUSTOMERS

- Rows: 388 · Columns: 155
- Constraints: PK: ACCOUNT_REF
- Purpose: Customer/account master: names, addresses, contacts, tax/pricing settings, credit/terms, balances, bank details, activity flags.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `ACCOUNT_REF` — VARCHAR(10), NOT NULL, null=0.0%, distinct=388
- `A_NAME` — VARCHAR(60), null=0.0%, distinct=380
- `ADDRESS_1` — VARCHAR(60), null=0.3%, distinct=358
- `ADDRESS_2` — VARCHAR(60), null=1.0%, distinct=221
- `ADDRESS_3` — VARCHAR(60), null=0.3%, distinct=103
- `ADDRESS_4` — VARCHAR(60), null=1.8%, distinct=33
- `ADDRESS_5` — VARCHAR(60), null=0.5%, distinct=322
- `C_ADDRESS_1` — VARCHAR(60), null=2.6%, distinct=341
- `C_ADDRESS_2` — VARCHAR(60), null=2.6%, distinct=217
- `C_ADDRESS_3` — VARCHAR(60), null=2.6%, distinct=161
- `C_ADDRESS_4` — VARCHAR(60), null=2.6%, distinct=180
- `C_ADDRESS_5` — VARCHAR(60), null=2.6%, distinct=108
- `CONTACT_NAME` — VARCHAR(30), null=28.4%, distinct=1
- `TELEPHONE` — VARCHAR(30), null=1.5%, distinct=262
- `TELEPHONE_2` — VARCHAR(30), null=1.5%, distinct=147
- `FAX` — VARCHAR(30), null=2.6%, distinct=52
- `E_MAIL` — VARCHAR(255), null=0.5%, distinct=240
- `WEB_ADDRESS` — VARCHAR(255), null=28.4%, distinct=1
- `TRADE_CONTACT` — VARCHAR(30), null=28.4%, distinct=1
- `DEL_NAME` — VARCHAR(60), null=28.4%, distinct=2
- `DEL_ADDRESS_1` — VARCHAR(60), null=28.4%, distinct=2
- `DEL_ADDRESS_2` — VARCHAR(60), null=28.4%, distinct=2
- `DEL_ADDRESS_3` — VARCHAR(60), null=28.4%, distinct=1
- `DEL_ADDRESS_4` — VARCHAR(60), null=28.4%, distinct=2
- `DEL_ADDRESS_5` — VARCHAR(60), null=28.4%, distinct=1
- `DEL_CONTACT_NAME` — VARCHAR(30), null=28.4%, distinct=1
- `DEL_TELEPHONE` — VARCHAR(30), null=28.4%, distinct=1
- `DEL_FAX` — VARCHAR(30), null=28.4%, distinct=1
- `ANALYSIS_1` — VARCHAR(30), null=28.4%, distinct=1
- `ANALYSIS_2` — VARCHAR(30), null=28.4%, distinct=1
- `ANALYSIS_3` — VARCHAR(30), null=28.4%, distinct=1
- `DEPT_NUMBER` — DECIMAL, EMPTY (100% null)
- `DEPT_NAME` — VARCHAR(60), null=28.4%, distinct=1
- `STATUS_NUMBER` — DECIMAL, EMPTY (100% null)
- `STATUS_TEXT` — VARCHAR(60), null=28.4%, distinct=1
- `DEF_TAX_CODE` — VARCHAR(3), null=0.0%, distinct=3
- `DEF_NOM_CODE` — VARCHAR(8), null=28.4%, distinct=1
- `VAT_REG_NUMBER` — VARCHAR(30), null=28.4%, distinct=1
- `CURRENCY` — DECIMAL, EMPTY (100% null)
- `COUNTRY_CODE` — VARCHAR(2), null=28.4%, distinct=1
- `DISCOUNT_TYPE` — DECIMAL, EMPTY (100% null)
- `DISCOUNT_RATE` — DOUBLE, EMPTY (100% null)
- `PRICING_REF` — VARCHAR(8), null=28.4%, distinct=1
- `SETTLEMENT_DISC_RATE` — DOUBLE, EMPTY (100% null)
- `SETTLEMENT_DUE_DAYS` — DECIMAL, EMPTY (100% null)
- `PAYMENT_DUE_DAYS` — DECIMAL, EMPTY (100% null)
- `CREDIT_LIMIT` — DOUBLE, null=7.0%, distinct=19
- `ACCOUNT_ON_HOLD` — DECIMAL, null=45.1%, distinct=2
- `TERMS` — VARCHAR(30), null=2.6%, distinct=5
- `RESTRICT_MAIL` — DECIMAL, EMPTY (100% null)
- `TERMS_AGREED` — DECIMAL, null=7.0%, distinct=2
- `DATE_ACCOUNT_OPENED` — TIMESTAMP, EMPTY (100% null)
- `DATE_NEXT_CREDIT` — TIMESTAMP, EMPTY (100% null)
- `DATE_LAST_CREDIT` — TIMESTAMP, EMPTY (100% null)
- `CREDIT_POSITION` — VARCHAR(19), null=28.4%, distinct=1
- `CREDIT_POS_CODE` — DECIMAL, EMPTY (100% null)
- `CAN_CHARGE` — DECIMAL, EMPTY (100% null)
- `USE_BACS` — DECIMAL, EMPTY (100% null)
- `BACS_REF` — VARCHAR(60), null=28.4%, distinct=1
- `BUREAU_CODE` — DECIMAL, EMPTY (100% null)
- `CREDIT_REF` — VARCHAR(60), null=28.4%, distinct=1
- `DATE_CREDIT_APPLIED` — TIMESTAMP, EMPTY (100% null)
- `DATE_CREDIT_RECEIVED` — TIMESTAMP, EMPTY (100% null)
- `OVERRIDE_TAX_CODE` — DECIMAL, EMPTY (100% null)
- `LAST_PAYMENT_DATE` — TIMESTAMP, EMPTY (100% null)
- `FIRST_INV_DATE` — TIMESTAMP, EMPTY (100% null)
- `AVERAGE_PAY_DAYS` — DOUBLE, EMPTY (100% null)
- `LAST_INV_DATE` — TIMESTAMP, EMPTY (100% null)
- `BALANCE` — DOUBLE, null=7.0%, distinct=109
- `TURNOVER_MTD` — DOUBLE, EMPTY (100% null)
- `TURNOVER_YTD` — DOUBLE, EMPTY (100% null)
- `PRIOR_YEAR` — DOUBLE, EMPTY (100% null)
- `BANK_NAME` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_ADDRESS_1` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_ADDRESS_2` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_ADDRESS_3` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_ADDRESS_4` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_ADDRESS_5` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_SORT_CODE` — VARCHAR(10), null=28.4%, distinct=1
- `BANK_ACCOUNT_NAME` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_ACCOUNT_NUMBER` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_IBAN` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_BIC` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_ROLLNUMBER` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_ADDITIONALREF1` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_ADDITIONALREF2` — VARCHAR(60), null=28.4%, distinct=1
- `BANK_ADDITIONALREF3` — VARCHAR(60), null=28.4%, distinct=1
- `DEFAULT_FUND_ID` — INTEGER, EMPTY (100% null)
- `GIFT_AID` — DECIMAL, EMPTY (100% null)
- `INVOICE_BF` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH1` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH2` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH3` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH4` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH5` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH6` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH7` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH8` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH9` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH10` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH11` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH12` — DOUBLE, EMPTY (100% null)
- `INVOICE_CF` — DOUBLE, EMPTY (100% null)
- `CREDIT_BF` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH1` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH2` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH3` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH4` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH5` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH6` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH7` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH8` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH9` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH10` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH11` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH12` — DOUBLE, EMPTY (100% null)
- `CREDIT_CF` — DOUBLE, EMPTY (100% null)
- `PAYMENT_BF` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH1` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH2` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH3` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH4` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH5` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH6` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH7` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH8` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH9` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH10` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH11` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH12` — DOUBLE, EMPTY (100% null)
- `PAYMENT_CF` — DOUBLE, EMPTY (100% null)
- `DISCOUNTRATING` — VARCHAR(50), null=17.8%, distinct=5
- `CASHCUSTOMER` — DECIMAL, null=91.5%, distinct=2
- `CANBOOKOUT` — DECIMAL, EMPTY (100% null)
- `SHOWPRICES` — VARCHAR(4), null=27.3%, distinct=3
- `VATCODE` — VARCHAR(3), null=28.4%, distinct=1
- `NEEDORDERREF` — DECIMAL, null=93.6%, distinct=2
- `ORDERREFPROMPT` — VARCHAR(100), null=28.1%, distinct=4
- `EMAIL` — VARCHAR(250), null=28.4%, distinct=1
- `E_DOCS` — CHAR(1), null=20.6%, distinct=2
- `E_DOCS_EMAIL` — VARCHAR(120), null=20.6%, distinct=188
- `SHOW_COMP_NAME` — DECIMAL, null=0.0%, distinct=1
- `SAGE_CUSTOMER` — INTEGER, null=3.1%, distinct=2
- `CPASS` — VARCHAR(25), null=28.4%, distinct=1
- `CPASS_HINT` — VARCHAR(100), null=28.4%, distinct=1
- `DISPATCH` — INTEGER, EMPTY (100% null)
- `COST_CUSTOMER` — DECIMAL, null=0.0%, distinct=2
- `AUTO_ORDER_CONFIRM` — VARCHAR(3), null=28.4%, distinct=3
- `PREFERCOMMETHOD` — INTEGER, EMPTY (100% null)
- `PREMIUM_CASH` — INTEGER, null=99.0%, distinct=1
- `EXCLUDE_ADD` — INTEGER, EMPTY (100% null)
- `DEL_CONFIRM` — INTEGER, EMPTY (100% null)
- `DELIVERY_INSTRUCTIONS` — VARCHAR(250), null=28.4%, distinct=1
- `DELNOTES` — VARCHAR(255), null=28.4%, distinct=1
- `INACTIVE` — VARCHAR(1), EMPTY (100% null)

### TADATA.DATAMODIFICATIONS

- Rows: 166 · Columns: 6
- Constraints: PK: CHANGECODE
- Purpose: Schema/script change log (CHANGECODE key; description/SQL fields).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `CHANGECODE` — VARCHAR(20), NOT NULL, null=0.0%, distinct=166
- `CHANGEDATE` — DATE, EMPTY (100% null)
- `CHANGETIME` — TIME, EMPTY (100% null)
- `CHANGEDESCRIPTION` — VARCHAR(150), EMPTY (100% null)
- `CHANGESQL` — TEXT BLOB, EMPTY (100% null)
- `DATABASENAME` — VARCHAR(100), NOT NULL, null=0.0%, distinct=2

### TADATA.DELIVERY_ENTRY

- Rows: 1 · Columns: 13
- Constraints: PK: RSID, CUSTOMER | FK: (RSID) → DELIVERY_MANIFEST.(RSID)
- Purpose: Delivery entry header (RSID/CUSTOMER key; link to delivery manifest).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `LONG_DATE` — VARCHAR(80), EMPTY (100% null)
- `COMMENTS` — TEXT BLOB, EMPTY (100% null)
- `TOWN` — VARCHAR(100), null=0.0%, distinct=1
- `CUSTNAME` — VARCHAR(100), null=0.0%, distinct=1
- `TOTAL_DUE` — DOUBLE, null=0.0%, distinct=1
- `CASHCUSTOMER` — INTEGER, null=0.0%, distinct=1
- `RSID` — VARCHAR(45), NOT NULL, null=0.0%, distinct=1
- `CUSTOMER` — VARCHAR(40), NOT NULL, null=0.0%, distinct=1
- `CUSTORDER` — VARCHAR(100), null=0.0%, distinct=1
- `DEVICEID` — VARCHAR(100), EMPTY (100% null)
- `SIGNATURE` — TEXT BLOB, EMPTY (100% null)
- `SIGBY` — VARCHAR(100), EMPTY (100% null)
- `CHECKEDBY` — VARCHAR(100), EMPTY (100% null)

### TADATA.DELIVERY_ITEM

- Rows: 1 · Columns: 12
- Constraints: PK: RSID, CUSTOMER, TRANSREF | FK: (RSID,CUSTOMER) → DELIVERY_ENTRY.(RSID,CUSTOMER)
- Purpose: Delivery line items linked to DELIVERY_ENTRY by RSID+CUSTOMER.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `TRANSREF` — INTEGER, NOT NULL, null=0.0%, distinct=1
- `AMOUNTPAID` — DOUBLE, null=0.0%, distinct=1
- `INCVAT` — DOUBLE, null=0.0%, distinct=1
- `OWING` — DOUBLE, null=0.0%, distinct=1
- `CUST_ORDER` — VARCHAR(50), null=0.0%, distinct=1
- `INVNO` — VARCHAR(50), null=0.0%, distinct=1
- `RSID` — VARCHAR(45), NOT NULL, null=0.0%, distinct=1
- `CUSTOMER` — VARCHAR(40), NOT NULL, null=0.0%, distinct=1
- `USERID` — VARCHAR(15), null=0.0%, distinct=1
- `DISABLED` — INTEGER, EMPTY (100% null)
- `DISABLED_BY` — VARCHAR(5), EMPTY (100% null)
- `DISABLED_WHEN` — TIMESTAMP, EMPTY (100% null)

### TADATA.DELIVERY_MANIFEST

- Rows: 2 · Columns: 6
- Constraints: PK: RSID
- Purpose: Delivery manifest header keyed by RSID.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `LONG_DATE` — VARCHAR(80), EMPTY (100% null)
- `DELIVERED` — DECIMAL, null=0.0%, distinct=1
- `CONFIRM_PRINTED` — DECIMAL, null=0.0%, distinct=1
- `MANIFEST_DATE` — DATE, null=0.0%, distinct=2
- `ADVICE_PRINTED` — DECIMAL, null=0.0%, distinct=1
- `RSID` — VARCHAR(45), NOT NULL, null=0.0%, distinct=2

### TADATA.DEL_CODES

- Rows: 9 · Columns: 2
- Constraints: PK: none declared
- Purpose: Delivery code lookup table.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `DEL_CODE` — VARCHAR(70), NOT NULL, null=0.0%, distinct=8
- `DESCRIPTION` — VARCHAR(250), NOT NULL, null=0.0%, distinct=8

### TADATA.FIELDMAPTABLE

- Rows: 1 · Columns: 3
- Constraints: PK: MAPNAME
- Purpose: Field mapping definitions (MAPNAME, path, illegal characters).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `MAPNAME` — VARCHAR(20), NOT NULL, null=0.0%, distinct=1
- `MAPPATH` — VARCHAR(250), null=0.0%, distinct=1
- `ILLEGAL_CHARS` — VARCHAR(20), null=0.0%, distinct=1

### TADATA.GLOBALPROGDEFS

- Rows: 1 · Columns: 160
- Constraints: PK: none declared
- Purpose: Single-row global application configuration/settings (160 columns: paths, policies, flags, SMTP, defaults).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `REVID` — DOUBLE, null=0.0%, distinct=1
- `REVDATE` — TIMESTAMP, EMPTY (100% null)
- `INSTALLDIR` — VARCHAR(100), EMPTY (100% null)
- `DBPATH` — VARCHAR(100), EMPTY (100% null)
- `MACHINEID` — VARCHAR(2), EMPTY (100% null)
- `T0` — DOUBLE, null=0.0%, distinct=1
- `T1` — DOUBLE, null=0.0%, distinct=1
- `T2` — DOUBLE, null=0.0%, distinct=1
- `T3` — DOUBLE, null=0.0%, distinct=1
- `T4` — DOUBLE, null=0.0%, distinct=1
- `T5` — DOUBLE, null=0.0%, distinct=1
- `T6` — DOUBLE, null=0.0%, distinct=1
- `T7` — DOUBLE, null=0.0%, distinct=1
- `T8` — DOUBLE, null=0.0%, distinct=1
- `T9` — DOUBLE, null=0.0%, distinct=1
- `LASTPRODCODE` — VARCHAR(10), EMPTY (100% null)
- `ALLOWPRICELISTCHANGES` — DECIMAL, null=0.0%, distinct=1
- `IMPORT_EXPORT_LOCATION` — VARCHAR(150), EMPTY (100% null)
- `PROGRAMPASSWORD` — VARCHAR(100), EMPTY (100% null)
- `AUTOMATIC_CODE_GEN` — DECIMAL, null=0.0%, distinct=1
- `DEFAULT_TAX_CODE` — VARCHAR(3), null=0.0%, distinct=1
- `CN` — VARCHAR(150), null=0.0%, distinct=1
- `A1` — VARCHAR(100), null=0.0%, distinct=1
- `A2` — VARCHAR(100), null=0.0%, distinct=1
- `T` — VARCHAR(70), null=0.0%, distinct=1
- `PC` — VARCHAR(10), null=0.0%, distinct=1
- `TEL` — VARCHAR(25), null=0.0%, distinct=1
- `FAX` — VARCHAR(25), null=0.0%, distinct=1
- `E` — VARCHAR(80), null=0.0%, distinct=1
- `W` — VARCHAR(100), null=0.0%, distinct=1
- `CLAB` — VARCHAR(4), EMPTY (100% null)
- `CREGNO` — VARCHAR(80), null=0.0%, distinct=1
- `VATNO` — VARCHAR(80), null=0.0%, distinct=1
- `TEL2` — VARCHAR(150), null=0.0%, distinct=1
- `REG1` — VARCHAR(150), null=0.0%, distinct=1
- `REG1TITLE` — VARCHAR(200), null=0.0%, distinct=1
- `REG2` — VARCHAR(150), null=0.0%, distinct=1
- `REG2TITLE` — VARCHAR(200), null=0.0%, distinct=1
- `VAT_REGISTERED` — DECIMAL, null=0.0%, distinct=1
- `SHOW_DELIVERY_INFO` — DECIMAL, null=0.0%, distinct=1
- `SHOW_PAYMENT_INFO` — DECIMAL, null=0.0%, distinct=1
- `BANNER_IMAGE` — TEXT BLOB, null=0.0%, distinct=1
- `BANNER_IMAGE_NAME` — VARCHAR(100), null=0.0%, distinct=1
- `PRINTABLE_FIELD_LIST` — TEXT BLOB, EMPTY (100% null)
- `BANNER_MESSAGE` — VARCHAR(200), EMPTY (100% null)
- `DEFAULT_EMAIL_BODY` — TEXT BLOB, EMPTY (100% null)
- `DEFAULT_EMAIL_SUBJECT` — VARCHAR(100), EMPTY (100% null)
- `DEFAULT_EMAIL_SIG` — TEXT BLOB, EMPTY (100% null)
- `STOCK_MODIFIED_WARNING` — DECIMAL, EMPTY (100% null)
- `DEFAULT_DEST_FOR_INVOICES` — VARCHAR(50), EMPTY (100% null)
- `DEFAULT_DOC_TYPE` — VARCHAR(50), null=0.0%, distinct=1
- `SAGEODBC` — VARCHAR(100), null=0.0%, distinct=1
- `USE_SAGE` — DECIMAL, null=0.0%, distinct=1
- `CSV_PATH` — VARCHAR(256), EMPTY (100% null)
- `ALLOW_INVOICE_DELETIONS` — DECIMAL, null=0.0%, distinct=1
- `QUOTES_TTL` — INTEGER, null=0.0%, distinct=1
- `SHOW_HEIGHT_WIDTH` — INTEGER, EMPTY (100% null)
- `SIMPLE_TAX_CODES` — INTEGER, EMPTY (100% null)
- `SHOW_WEIGHT` — INTEGER, EMPTY (100% null)
- `RESTRICT_ACCESS` — INTEGER, null=0.0%, distinct=1
- `STAY_LOGGED_IN` — INTEGER, null=0.0%, distinct=1
- `LOG_OUT_AFTER` — INTEGER, EMPTY (100% null)
- `LOGIN_DURATION` — INTEGER, EMPTY (100% null)
- `SFP` — VARCHAR(100), null=0.0%, distinct=1
- `SPP` — VARCHAR(100), null=0.0%, distinct=1
- `DELIVERY_COLLECTION_OPTION` — INTEGER, null=0.0%, distinct=1
- `SHOW_PROMISE_DATE` — INTEGER, null=0.0%, distinct=1
- `LOCKED_WHEN` — VARCHAR(25), EMPTY (100% null)
- `GEN_REPORT` — TEXT BLOB, null=0.0%, distinct=1
- `CID` — VARCHAR(10), EMPTY (100% null)
- `NOU` — VARCHAR(10), null=0.0%, distinct=1
- `ASO` — VARCHAR(50), null=0.0%, distinct=1
- `FAXSERVER` — VARCHAR(120), null=0.0%, distinct=1
- `FAX_OUTBOX` — VARCHAR(255), null=0.0%, distinct=1
- `CASH_POLICY` — VARCHAR(20), EMPTY (100% null)
- `EMAIL_HEADER` — TEXT BLOB, EMPTY (100% null)
- `EMAIL_IMAGE` — TEXT BLOB, EMPTY (100% null)
- `EMAIL_FOOTER` — TEXT BLOB, EMPTY (100% null)
- `SUP_ORDER_POLICY` — VARCHAR(20), EMPTY (100% null)
- `ALWAYS_PRINT_ADVICE_NOTE` — VARCHAR(4), null=0.0%, distinct=1
- `ADVICE_NAME_POLICY` — VARCHAR(30), null=0.0%, distinct=1
- `ADVICEPREFIX` — VARCHAR(6), EMPTY (100% null)
- `SO_ONLY` — DECIMAL, null=0.0%, distinct=1
- `COMPLEX_STOCK` — DECIMAL, null=0.0%, distinct=1
- `SHOW_WIDTH_HEIGHT` — INTEGER, null=0.0%, distinct=1
- `SMTPSERVER` — VARCHAR(100), null=0.0%, distinct=1
- `DEFAULTREPLY` — VARCHAR(120), null=0.0%, distinct=1
- `SMTPPORT` — INTEGER, EMPTY (100% null)
- `EU` — VARCHAR(120), null=0.0%, distinct=1
- `EP` — VARCHAR(30), null=0.0%, distinct=1
- `GLOBALNOMCODE` — VARCHAR(10), null=0.0%, distinct=1
- `SU` — VARCHAR(21), null=0.0%, distinct=1
- `SP` — VARCHAR(25), null=0.0%, distinct=1
- `E_DOCS_LOC` — VARCHAR(255), EMPTY (100% null)
- `LIMIT1` — FLOAT, EMPTY (100% null)
- `LIMIT1ADJ` — FLOAT, EMPTY (100% null)
- `LIMIT2` — FLOAT, EMPTY (100% null)
- `LIMIT2ADJ` — FLOAT, EMPTY (100% null)
- `LIMIT3` — FLOAT, EMPTY (100% null)
- `LIMIT3ADJ` — FLOAT, EMPTY (100% null)
- `LIMIT4` — FLOAT, EMPTY (100% null)
- `LIMIT4ADJ` — FLOAT, EMPTY (100% null)
- `QUOTES_LAST_CLEANED` — DATE, null=0.0%, distinct=1
- `SAGE_LAST_UPDATED` — DATE, null=0.0%, distinct=1
- `LAST_AUDIT_DATE` — DATE, null=0.0%, distinct=1
- `MINIMUM_TRANS_CHARGE` — FLOAT, EMPTY (100% null)
- `ACCOUNT_EMAIL` — VARCHAR(80), null=0.0%, distinct=1
- `LATESTDATE` — DATE, null=0.0%, distinct=1
- `DBP` — VARCHAR(20), EMPTY (100% null)
- `DEFAULT_EMAIL` — INTEGER, null=0.0%, distinct=1
- `DROP_BELOW_MIN_OK` — INTEGER, null=0.0%, distinct=1
- `AF` — TEXT BLOB, null=0.0%, distinct=1
- `PROGUPDATE` — TEXT BLOB, null=0.0%, distinct=1
- `ALLOW_UPDATE` — VARCHAR(4), null=0.0%, distinct=1
- `UPDATE_VERSION` — VARCHAR(60), null=0.0%, distinct=1
- `DEFAULT_PERSONAL_REPLY` — INTEGER, null=0.0%, distinct=1
- `QSLIMIT` — FLOAT, null=0.0%, distinct=1
- `OC_SUBJECT` — VARCHAR(150), EMPTY (100% null)
- `OC_MESSAGE` — TEXT BLOB, EMPTY (100% null)
- `POLICE_MISSING_PRICE` — VARCHAR(1), null=0.0%, distinct=1
- `AUTO_SWITCH` — VARCHAR(1), EMPTY (100% null)
- `BANK_NAME` — VARCHAR(200), null=0.0%, distinct=1
- `BANK_SORT_CODE` — VARCHAR(50), null=0.0%, distinct=1
- `BACNK_ACC` — VARCHAR(100), null=0.0%, distinct=1
- `ENABLEAUTOALERT` — INTEGER, EMPTY (100% null)
- `TXTAPI` — VARCHAR(200), EMPTY (100% null)
- `TXWEBSITE` — VARCHAR(200), EMPTY (100% null)
- `ORDERCOMPLETEMSG` — VARCHAR(130), EMPTY (100% null)
- `SCANNER` — VARCHAR(120), EMPTY (100% null)
- `ALWAYSSHOWOPAID` — INTEGER, EMPTY (100% null)
- `ALLOWZEROBALANCE` — INTEGER, EMPTY (100% null)
- `PRODUCTIONMANAGER` — VARCHAR(12), EMPTY (100% null)
- `PROD_ALERT_PRIOR_DAYS` — INTEGER, EMPTY (100% null)
- `LAST_PROD_ALERT` — DATE, EMPTY (100% null)
- `COMP_OPTION` — INTEGER, EMPTY (100% null)
- `COMPLETEAFTERSIG` — INTEGER, EMPTY (100% null)
- `DBLOC` — VARCHAR(200), EMPTY (100% null)
- `INIST_ON_REQUIRED_DATE` — INTEGER, EMPTY (100% null)
- `SO_CHECK` — INTEGER, EMPTY (100% null)
- `RETURNS_LAST_CHECKED` — DATE, EMPTY (100% null)
- `PROD_DATE_FIELD` — VARCHAR(30), EMPTY (100% null)
- `QUOTE_MESSAGE` — TEXT BLOB, EMPTY (100% null)
- `OVERRIDE_ONHOLD` — VARCHAR(1), null=0.0%, distinct=1
- `AUTOHOLD` — VARCHAR(1), EMPTY (100% null)
- `SIMPLESAVE` — INTEGER, EMPTY (100% null)
- `SERVERIP` — VARCHAR(50), EMPTY (100% null)
- `SERVERPORT` — VARCHAR(20), EMPTY (100% null)
- `ACCOUNTSPACKAGE` — VARCHAR(30), EMPTY (100% null)
- `DEFAULTTERMS` — INTEGER, EMPTY (100% null)
- `EMAILASSENT` — INTEGER, EMPTY (100% null)
- `ENERGY_SURCHARGE` — FLOAT, EMPTY (100% null)
- `LASTTABLEDSYNCED` — DATE, EMPTY (100% null)
- `TERMS` — TEXT BLOB, EMPTY (100% null)
- `CREDIT_LAST_RAN` — DATE, null=0.0%, distinct=1
- `CREDIT_STATION` — VARCHAR(12), EMPTY (100% null)
- `REMINDER_FOR_ORDERS_AFTER` — INTEGER, EMPTY (100% null)
- `REMINDER_FOR_QUOTES_AFTER` — INTEGER, EMPTY (100% null)
- `SIMPLIFIED_ORDERS` — INTEGER, EMPTY (100% null)
- `LASTTABLES_SYNCED` — DATE, EMPTY (100% null)
- `MAIN_DATABASE` — INTEGER, EMPTY (100% null)

### TADATA.INVOICE

- Rows: 233,002 · Columns: 132
- Constraints: PK: TRANSID | UNIQUE: SUPPLIER_ORDERID; INVOICENUMBER
- Purpose: Transaction header table: invoices, quotes, orders, credits, cash sales and supplier orders share this table; all rows are distinguished by INVOICETYPE / INVOICENUMBER prefix / CASHCUSTOMER.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `INVOICENUMBER` — VARCHAR(14), null=12.0%, distinct=205008
- `INVDATE` — TIMESTAMP, EMPTY (100% null)
- `CUSTREF` — VARCHAR(10), null=0.0%, distinct=668
- `CUSTNAME` — VARCHAR(50), null=0.0%, distinct=16579
- `ADDR1` — VARCHAR(70), null=0.0%, distinct=8427
- `ADDR2` — VARCHAR(70), null=0.0%, distinct=4420
- `ADDR3` — VARCHAR(70), null=0.0%, distinct=2273
- `ADDR4` — VARCHAR(70), null=0.0%, distinct=741
- `DEL1` — VARCHAR(70), null=10.9%, distinct=4836
- `DEL2` — VARCHAR(70), null=10.9%, distinct=1033
- `DEL3` — VARCHAR(70), null=10.9%, distinct=799
- `DEL4` — VARCHAR(70), null=10.9%, distinct=323
- `VATRATE` — DOUBLE, null=11.6%, distinct=3
- `POSTED` — DECIMAL, EMPTY (100% null)
- `PRINTED` — DECIMAL, EMPTY (100% null)
- `PROCINVOICETOT` — DOUBLE, null=11.8%, distinct=1
- `GENINVOICETOT` — DOUBLE, null=11.8%, distinct=33956
- `VATTOT` — DOUBLE, null=1.9%, distinct=27292
- `DISCOUNT` — DOUBLE, EMPTY (100% null)
- `CUSTORDER` — VARCHAR(100), null=75.8%, distinct=21825
- `PAID` — DECIMAL, null=57.7%, distinct=2
- `INCVAT` — DOUBLE, null=1.9%, distinct=45915
- `TOTALWEIGHT` — DOUBLE, null=11.8%, distinct=2
- `TOTALLINEAR` — DOUBLE, null=11.8%, distinct=1
- `DATEEXPIRES` — TIMESTAMP, EMPTY (100% null)
- `CREATEDBY` — VARCHAR(4), null=0.4%, distinct=111
- `DATECREATED` — TIMESTAMP, null=0.0%, distinct=31943
- `TIMECREATED` — TIMESTAMP, null=0.4%, distinct=216497
- `COLLECTIONITEM` — DECIMAL, null=16.3%, distinct=2
- `DELIVERYITEM` — DECIMAL, null=28.4%, distinct=2
- `DELIVERYDATE` — TIMESTAMP, EMPTY (100% null)
- `COD` — DOUBLE, EMPTY (100% null)
- `POSTCODE` — VARCHAR(10), null=10.9%, distinct=7537
- `TEL` — VARCHAR(50), null=10.9%, distinct=2714
- `STATUS` — VARCHAR(50), null=83.6%, distinct=2
- `VATCODE` — VARCHAR(3), null=11.7%, distinct=2
- `totalarea` — DOUBLE, null=11.8%, distinct=1
- `Weight` — DOUBLE, EMPTY (100% null)
- `CHEQUEREF` — VARCHAR(50), EMPTY (100% null)
- `PAYMENT_METHOD` — VARCHAR(25), EMPTY (100% null)
- `DELNAME` — VARCHAR(100), null=10.9%, distinct=572
- `DEL_POST_CODE` — VARCHAR(10), null=20.6%, distinct=1545
- `NOTES` — TEXT BLOB, null=99.6%, distinct=1014
- `EMAIL` — VARCHAR(255), null=0.0%, distinct=1269
- `TRANSDATE` — DATE, null=0.0%, distinct=3540
- `TRANSID` — INTEGER, NOT NULL, null=0.0%, distinct=233002
- `INVNO` — VARCHAR(50), EMPTY (100% null)
- `ARCHIVED` — DECIMAL, null=0.0%, distinct=2
- `DISCOUNTRATING` — VARCHAR(50), null=11.7%, distinct=5
- `MODIFICATIONS` — TEXT BLOB, EMPTY (100% null)
- `HAS_MODIFICAITONS` — INTEGER, null=0.0%, distinct=1
- `EXVAT` — DOUBLE, null=1.9%, distinct=41571
- `ORIGINAL_REFERENCE` — VARCHAR(100), null=93.4%, distinct=15440
- `ORIGINAL_TYPE` — VARCHAR(100), null=67.5%, distinct=7
- `COLLECT_DELIVER_DATE` — DATE, null=28.3%, distinct=3540
- `COLLECT_DELIVER_TIME` — TIME, EMPTY (100% null)
- `FAXED` — DECIMAL, null=0.0%, distinct=1
- `TOTALPAID` — FLOAT, EMPTY (100% null)
- `CASHCUSTOMER` — DECIMAL, null=0.0%, distinct=2
- `INVOICETYPE` — VARCHAR(20), null=0.4%, distinct=8
- `SUPPLIERID` — VARCHAR(10), EMPTY (100% null)
- `ATTN` — VARCHAR(50), EMPTY (100% null)
- `DATE_PLACED` — DATE, null=99.6%, distinct=696
- `PLACEDBY` — VARCHAR(10), EMPTY (100% null)
- `SUPPLIERNOTES` — TEXT BLOB, EMPTY (100% null)
- `DATE_COMPLETED` — DATE, null=88.9%, distinct=2987
- `REQUIREDBY` — DATE, null=99.5%, distinct=757
- `FOR_CUSTOMER_ORDER` — CHAR(1), null=89.1%, distinct=1
- `ORDER_SENT` — CHAR(1), null=89.1%, distinct=1
- `SUP_ORDER_COMP` — CHAR(1), EMPTY (100% null)
- `SUPPLIER_ORDERID` — VARCHAR(14), null=88.4%, distinct=27104
- `FAX` — VARCHAR(60), null=99.2%, distinct=79
- `FAXNUMBER` — VARCHAR(50), null=11.7%, distinct=123
- `IS_ADD_HOC_ORDER` — CHAR(1), null=0.0%, distinct=2
- `SUP_ORDER_POLICY` — VARCHAR(20), EMPTY (100% null)
- `NEEDPRICES` — CHAR(1), EMPTY (100% null)
- `NEEDPRICE` — CHAR(1), null=98.8%, distinct=2
- `FAXDATA` — TEXT BLOB, EMPTY (100% null)
- `RECIPIENTNAME` — VARCHAR(100), null=99.8%, distinct=4
- `SENDERNAME` — VARCHAR(100), null=88.4%, distinct=6
- `SENDERCOMPANY` — VARCHAR(100), EMPTY (100% null)
- `SENDERTEL` — VARCHAR(250), null=88.4%, distinct=4
- `SENDEREMAIL` — VARCHAR(100), null=88.4%, distinct=7
- `SENDERFAX` — VARCHAR(25), null=88.4%, distinct=1
- `TIMESENT` — TIME, EMPTY (100% null)
- `SENTSTATUS` — VARCHAR(50), null=87.2%, distinct=5
- `SENTSTATUS_EXTENDED` — VARCHAR(50), EMPTY (100% null)
- `SEND_VIA` — VARCHAR(20), null=88.4%, distinct=4
- `TEL2` — VARCHAR(50), null=11.7%, distinct=653
- `ADVICE_PRINTED` — INTEGER, null=71.8%, distinct=2
- `LASTPASS` — VARCHAR(25), null=11.7%, distinct=30
- `TRANSMITTIME` — TIMESTAMP, null=94.3%, distinct=13233
- `ORDER_CHANGED_FLAG` — DECIMAL, null=0.0%, distinct=2
- `O_TYPE` — VARCHAR(70), null=0.0%, distinct=1
- `LASTUSER` — VARCHAR(25), null=11.7%, distinct=33
- `INTERNAL_REF` — VARCHAR(50), EMPTY (100% null)
- `PAY_REFERENCE` — VARCHAR(30), EMPTY (100% null)
- `DEL_ORDER` — INTEGER, null=0.0%, distinct=1
- `EMAILED` — INTEGER, null=99.3%, distinct=1
- `JOBSHEET_PRINTED` — INTEGER, EMPTY (100% null)
- `AMOUNTPAID` — FLOAT, null=57.8%, distinct=15282
- `DATE_PAID` — DATE, null=70.2%, distinct=3525
- `NEEDED_ASAP` — INTEGER, EMPTY (100% null)
- `ORDER_TAKEN_BY` — VARCHAR(15), EMPTY (100% null)
- `DATE_TAKEN` — DATE, EMPTY (100% null)
- `DATECOMPLETED` — DATE, EMPTY (100% null)
- `SUPPLIER_SET` — VARCHAR(1), null=11.6%, distinct=2
- `PROMISE_DATE` — DATE, null=94.8%, distinct=3003
- `QUOTE_EMAILED` — DATE, null=99.3%, distinct=1177
- `SUPPLIER_INVOICE_REF` — VARCHAR(120), null=92.0%, distinct=17727
- `TERMS` — VARCHAR(30), null=11.7%, distinct=7
- `INVOICE_CREATED` — DATE, null=28.6%, distinct=3532
- `DATE_LAST_SENT` — TIMESTAMP, null=58.7%, distinct=94963
- `CUSTSIGPAD` — TEXT BLOB, null=80.8%, distinct=44716
- `CUSTSIGBMP` — TEXT BLOB, null=80.7%, distinct=44949
- `ORDERCONFIRMSENT` — TIMESTAMP, EMPTY (100% null)
- `SIG_NAME` — VARCHAR(120), null=83.5%, distinct=834
- `REMIND_VIA` — INTEGER, null=20.7%, distinct=4
- `INTERNAL` — INTEGER, EMPTY (100% null)
- `HIDE_PROCESSING` — INTEGER, EMPTY (100% null)
- `DEL_NOTE` — VARCHAR(255), null=90.3%, distinct=30
- `DATERECEIVED` — DATE, null=89.9%, distinct=2428
- `PREMIUM_CASH` — INTEGER, null=40.8%, distinct=2
- `DEL_CONTACT` — VARCHAR(70), null=67.9%, distinct=10
- `DELCONFIRMEDBY` — VARCHAR(10), null=88.6%, distinct=1
- `DEL_CONFIRM` — INTEGER, null=67.7%, distinct=2
- `DEL_DATE_CHANGED` — INTEGER, EMPTY (100% null)
- `DELCHANGED` — INTEGER, EMPTY (100% null)
- `ONDELIVERY` — VARCHAR(200), EMPTY (100% null)
- `DELIVERYCONFIRMED` — INTEGER, EMPTY (100% null)
- `WORK_CHECKED` — INTEGER, EMPTY (100% null)
- `DATEJOBPRINTED` — DATE, EMPTY (100% null)

### TADATA.INVOICEDETAILS

- Rows: 716,986 · Columns: 71
- Constraints: PK: LINEID | FK: (TRANSID) → INVOICE.(TRANSID)
- Purpose: Transaction line items linked to INVOICE.TRANSID; pricing, discounts, VAT, cost, stock/man codes, quantities, status.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `LINEID` — INTEGER, NOT NULL, null=0.0%, distinct=716986
- `WIDTH` — INTEGER, EMPTY (100% null)
- `HEIGHT` — INTEGER, EMPTY (100% null)
- `TOTALH` — DOUBLE, EMPTY (100% null)
- `TOTALW` — DOUBLE, EMPTY (100% null)
- `UNIT` — VARCHAR(5), EMPTY (100% null)
- `PRICE` — DOUBLE, null=0.5%, distinct=16827
- `BEFOREDISC` — DOUBLE, EMPTY (100% null)
- `DISC` — DOUBLE, null=0.5%, distinct=57759
- `DISCRATE` — DOUBLE, null=16.3%, distinct=1000
- `PRINTLABEL` — DECIMAL, EMPTY (100% null)
- `LABELSTOPRINT` — DECIMAL, EMPTY (100% null)
- `WEIGHT` — DOUBLE, null=0.5%, distinct=2
- `TOTALLINEAR` — DOUBLE, EMPTY (100% null)
- `TOTALAREA` — DOUBLE, EMPTY (100% null)
- `TAXCODE` — VARCHAR(3), null=2.7%, distinct=2
- `VAT` — DOUBLE, null=0.5%, distinct=52417
- `EXVAT` — DOUBLE, null=0.5%, distinct=54694
- `INCVAT` — DOUBLE, null=0.5%, distinct=54970
- `TAX_AS_PERCENTAGE` — FLOAT, EMPTY (100% null)
- `GLASSITEM` — INTEGER, EMPTY (100% null)
- `AREA` — FLOAT, EMPTY (100% null)
- `LINEAR` — FLOAT, EMPTY (100% null)
- `TRANSID` — INTEGER, NOT NULL, null=0.0%, distinct=207459
- `SHOW_FOR_PROCESSING` — INTEGER, null=8.6%, distinct=1
- `MINIMUM_QTY` — FLOAT, null=8.6%, distinct=1
- `MEASUREDIN` — VARCHAR(20), null=0.4%, distinct=2
- `PRODUCE_LABEL` — INTEGER, null=0.0%, distinct=1
- `WEIGHT_PER` — FLOAT, null=8.6%, distinct=1
- `VATRATE` — FLOAT, null=22.2%, distinct=2
- `BOOKEDOUT` — INTEGER, EMPTY (100% null)
- `SUPPLIERID` — VARCHAR(8), null=12.3%, distinct=260
- `RECIEVED` — CHAR(1), null=0.0%, distinct=1
- `QTY_REC` — INTEGER, null=87.1%, distinct=135
- `DATECREATED` — DATE, null=99.7%, distinct=1355
- `SUPCOST` — FLOAT, null=11.4%, distinct=10526
- `DATE_ITEMS_RECIEVED` — DATE, EMPTY (100% null)
- `NEEDPRICES` — CHAR(1), null=0.0%, distinct=1
- `NEEDPRICE` — CHAR(1), EMPTY (100% null)
- `CANCEL_ITEM` — DECIMAL, null=0.0%, distinct=2
- `GAP` — INTEGER, EMPTY (100% null)
- `STOCKCODE` — VARCHAR(30), null=8.5%, distinct=23558
- `MAN_CODE` — VARCHAR(30), null=8.4%, distinct=21025
- `CALCULATED_PRICE` — DOUBLE, null=0.5%, distinct=54678
- `PRINT_ORDER` — FLOAT, null=0.4%, distinct=713789
- `QTY` — FLOAT, null=0.0%, distinct=217
- `SUPPLIER_ORDERID` — VARCHAR(14), null=87.6%, distinct=25928
- `FILTERNAME` — VARCHAR(80), null=99.6%, distinct=2073
- `DESCRIPTION` — VARCHAR(250), null=0.0%, distinct=70470
- `PRICE_PER_BOX` — DOUBLE, null=8.6%, distinct=1
- `ITEM_NOTE` — VARCHAR(150), null=8.1%, distinct=817
- `SPECIAL_RATE_SET` — INTEGER, null=8.6%, distinct=1
- `INHERIT_DISCOUNT` — INTEGER, null=8.6%, distinct=1
- `BOXSIZE` — FLOAT, null=8.6%, distinct=1
- `HIDE` — INTEGER, null=99.9%, distinct=2
- `CUSTNAME` — VARCHAR(70), null=90.6%, distinct=2099
- `LINETOTAL` — FLOAT, null=99.0%, distinct=4704
- `USERID` — VARCHAR(15), null=24.3%, distinct=46
- `SUBCATID` — INTEGER, null=24.6%, distinct=1262
- `ITEM_STATUS` — INTEGER, null=46.2%, distinct=9
- `SHOW_BARCODE` — INTEGER, null=63.4%, distinct=1
- `ICB` — VARCHAR(10), null=98.8%, distinct=12
- `THICKNESS` — FLOAT, null=81.8%, distinct=1
- `ORIGINALREFERENCE` — VARCHAR(60), EMPTY (100% null)
- `TCB` — TIMESTAMP, null=98.8%, distinct=2427
- `GONE` — INTEGER, EMPTY (100% null)
- `ON_ORDER` — INTEGER, EMPTY (100% null)
- `LOCATION` — VARCHAR(100), EMPTY (100% null)
- `BOOKED_IN_BY` — VARCHAR(10), EMPTY (100% null)
- `HIDE_LABEL` — INTEGER, null=90.3%, distinct=1
- `QTY_REC_R` — FLOAT, EMPTY (100% null)

### TADATA.ITEMSTATUS

- Rows: 1 · Columns: 3
- Constraints: PK: ITEM_CODE | UNIQUE: ITEM_STATUS
- Purpose: Item status lookup table (ITEM_CODE key, status and colour).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `ITEM_CODE` — INTEGER, NOT NULL, null=0.0%, distinct=1
- `ITEM_STATUS` — VARCHAR(250), null=0.0%, distinct=1
- `STAT_COLOUR` — VARCHAR(100), null=0.0%, distinct=1

### TADATA.JOBCOM

- Rows: 19 · Columns: 15
- Constraints: PK: TRANSID, CDATE, CTIME | FK: (TRANSID) → INVOICE.(TRANSID)
- Purpose: Job communications (TRANSID/CDATE/CTIME key; linked to INVOICE).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `TRANSID` — INTEGER, NOT NULL, null=0.0%, distinct=18
- `CDATE` — DATE, NOT NULL, null=0.0%, distinct=8
- `CTIME` — TIME, NOT NULL, null=0.0%, distinct=19
- `MSG` — TEXT BLOB, EMPTY (100% null)
- `MSGBODY` — TEXT BLOB, null=78.9%, distinct=4
- `SUBJECT` — VARCHAR(80), null=0.0%, distinct=9
- `USERID` — VARCHAR(10), EMPTY (100% null)
- `TOFIELD` — VARCHAR(200), null=0.0%, distinct=14
- `CONTACT_TYPE` — VARCHAR(20), null=0.0%, distinct=1
- `MESSAGE_CLASS` — VARCHAR(50), null=0.0%, distinct=1
- `ORIGINAL_EMAIL` — TEXT BLOB, EMPTY (100% null)
- `DOCUMENT` — TEXT BLOB, null=0.0%, distinct=19
- `RESOLVED` — INTEGER, EMPTY (100% null)
- `RESOLVED_BY` — VARCHAR(10), EMPTY (100% null)
- `SOLUTION` — VARCHAR(200), EMPTY (100% null)

### TADATA.JOB_STATUS_HISTORY

- Rows: 18,883 · Columns: 7
- Constraints: PK: none declared | FK: (TRANSID) → INVOICE.(TRANSID)
- Purpose: Job/transaction status history linked to INVOICE.TRANSID.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `TRANSID` — INTEGER, NOT NULL, null=0.0%, distinct=18882
- `ENTRYDATE` — DATE, NOT NULL, null=0.0%, distinct=2705
- `ENTRYTIME` — TIME, NOT NULL, null=0.0%, distinct=13485
- `ACTION` — VARCHAR(100), EMPTY (100% null)
- `CHANGED_BY` — VARCHAR(20), null=0.0%, distinct=1
- `JSID` — INTEGER, null=13.8%, distinct=16270
- `ENTRYDESC` — TEXT BLOB, null=0.0%, distinct=18883

### TADATA.MOBILE_DEVICES

- Rows: 1 · Columns: 2
- Constraints: PK: DEVICEID
- Purpose: Registered mobile devices (DEVICEID key).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `DEVICEID` — VARCHAR(30), NOT NULL, null=0.0%, distinct=1
- `DESCRIPTION` — VARCHAR(100), EMPTY (100% null)

### TADATA.PROJECTUPDATE

- Rows: 1 · Columns: 5
- Constraints: PK: none declared
- Purpose: Application/project update metadata (product, version, date, description).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `UPDATEDATE` — TIMESTAMP, null=0.0%, distinct=1
- `MXPRODUCT` — VARCHAR(100), NOT NULL, null=0.0%, distinct=1
- `UPDATEDESC` — TEXT BLOB, NOT NULL, null=0.0%, distinct=1
- `UpdateTitle` — VARCHAR(200), EMPTY (100% null)
- `MXVERSION` — VARCHAR(20), NOT NULL, null=0.0%, distinct=1

### TADATA.SALES_TEMPLATES

- Rows: 2 · Columns: 3
- Constraints: PK: TEMPLATE_NAME
- Purpose: Sales template definitions (TEMPLATE_NAME key).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `TEMPLATE_NAME` — VARCHAR(100), NOT NULL, null=0.0%, distinct=2
- `DETAILS` — TEXT BLOB, null=0.0%, distinct=2
- `DESCRIPTION` — VARCHAR(200), null=0.0%, distinct=2

### TADATA.SERVERLIST

- Rows: 61 · Columns: 3
- Constraints: PK: none declared
- Purpose: Server endpoint list (IP/name/email).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `SERVERIP` — VARCHAR(50), NOT NULL, null=0.0%, distinct=17
- `EMAIL` — VARCHAR(150), null=96.7%, distinct=2
- `SERVER_NAME` — VARCHAR(120), null=0.0%, distinct=61

### TADATA.SPECIFIC_PERMISSIONS

- Rows: 3 · Columns: 2
- Constraints: PK: USERID, DOCUMENT_TYPE | FK: (DOCUMENT_TYPE) → TRANSCONTROL.(TRANSTYPE)
- Purpose: User permissions per document type; FK DOCUMENT_TYPE → TRANSCONTROL.TRANSTYPE.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `USERID` — VARCHAR(15), NOT NULL, null=0.0%, distinct=3
- `DOCUMENT_TYPE` — VARCHAR(20), NOT NULL, null=0.0%, distinct=1

### TADATA.SUPPLIERS

- Rows: 149 · Columns: 133
- Constraints: PK: ACCOUNT_REF
- Purpose: Supplier master: addresses, contacts, tax/terms/credit, balances, bank details, flags (133 cols).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `ACCOUNT_REF` — VARCHAR(8), NOT NULL, null=0.0%, distinct=149
- `A_NAME` — VARCHAR(60), null=0.0%, distinct=149
- `ADDRESS_1` — VARCHAR(60), null=12.8%, distinct=121
- `ADDRESS_2` — VARCHAR(60), null=13.4%, distinct=104
- `ADDRESS_3` — VARCHAR(60), null=12.8%, distinct=105
- `ADDRESS_4` — VARCHAR(60), null=18.1%, distinct=52
- `ADDRESS_5` — VARCHAR(60), null=12.8%, distinct=118
- `C_ADDRESS_1` — VARCHAR(60), null=18.1%, distinct=113
- `C_ADDRESS_2` — VARCHAR(60), null=18.1%, distinct=116
- `C_ADDRESS_3` — VARCHAR(60), null=18.1%, distinct=105
- `C_ADDRESS_4` — VARCHAR(60), null=18.1%, distinct=83
- `C_ADDRESS_5` — VARCHAR(60), null=18.1%, distinct=66
- `CONTACT_NAME` — VARCHAR(30), null=96.0%, distinct=5
- `TELEPHONE` — VARCHAR(30), null=18.1%, distinct=114
- `TELEPHONE_2` — VARCHAR(30), EMPTY (100% null)
- `FAX` — VARCHAR(30), null=13.4%, distinct=107
- `E_MAIL` — VARCHAR(255), null=4.0%, distinct=101
- `WEB_ADDRESS` — VARCHAR(255), null=99.3%, distinct=1
- `TRADE_CONTACT` — VARCHAR(30), EMPTY (100% null)
- `DEL_NAME` — VARCHAR(60), EMPTY (100% null)
- `DEL_ADDRESS_1` — VARCHAR(60), EMPTY (100% null)
- `DEL_ADDRESS_2` — VARCHAR(60), EMPTY (100% null)
- `DEL_ADDRESS_3` — VARCHAR(60), EMPTY (100% null)
- `DEL_ADDRESS_4` — VARCHAR(60), EMPTY (100% null)
- `DEL_ADDRESS_5` — VARCHAR(60), EMPTY (100% null)
- `DEL_CONTACT_NAME` — VARCHAR(30), EMPTY (100% null)
- `DEL_TELEPHONE` — VARCHAR(30), EMPTY (100% null)
- `DEL_FAX` — VARCHAR(30), EMPTY (100% null)
- `ANALYSIS_1` — VARCHAR(30), EMPTY (100% null)
- `ANALYSIS_2` — VARCHAR(30), EMPTY (100% null)
- `ANALYSIS_3` — VARCHAR(30), EMPTY (100% null)
- `DEPT_NUMBER` — DECIMAL, EMPTY (100% null)
- `DEPT_NAME` — VARCHAR(60), EMPTY (100% null)
- `STATUS_NUMBER` — DECIMAL, EMPTY (100% null)
- `STATUS_TEXT` — VARCHAR(60), EMPTY (100% null)
- `DEF_TAX_CODE` — VARCHAR(3), EMPTY (100% null)
- `DEF_NOM_CODE` — VARCHAR(8), EMPTY (100% null)
- `VAT_REG_NUMBER` — VARCHAR(30), EMPTY (100% null)
- `CURRENCY` — DECIMAL, EMPTY (100% null)
- `COUNTRY_CODE` — VARCHAR(2), EMPTY (100% null)
- `DISCOUNT_RATE` — DOUBLE, EMPTY (100% null)
- `SETTLEMENT_DISC_RATE` — DOUBLE, EMPTY (100% null)
- `SETTLEMENT_DUE_DAYS` — DECIMAL, EMPTY (100% null)
- `PAYMENT_DUE_DAYS` — DECIMAL, EMPTY (100% null)
- `CREDIT_LIMIT` — DOUBLE, EMPTY (100% null)
- `ACCOUNT_ON_HOLD` — DECIMAL, EMPTY (100% null)
- `TERMS` — VARCHAR(30), EMPTY (100% null)
- `RESTRICT_MAIL` — DECIMAL, EMPTY (100% null)
- `TERMS_AGREED` — DECIMAL, EMPTY (100% null)
- `DATE_ACCOUNT_OPENED` — TIMESTAMP, EMPTY (100% null)
- `DATE_NEXT_CREDIT` — TIMESTAMP, EMPTY (100% null)
- `DATE_LAST_CREDIT` — TIMESTAMP, EMPTY (100% null)
- `CREDIT_POSITION` — VARCHAR(19), EMPTY (100% null)
- `CREDIT_POS_CODE` — DECIMAL, EMPTY (100% null)
- `USE_BACS` — DECIMAL, EMPTY (100% null)
- `USE_BSOC` — DECIMAL, EMPTY (100% null)
- `BACS_REF` — VARCHAR(60), EMPTY (100% null)
- `BUREAU_CODE` — DECIMAL, EMPTY (100% null)
- `CREDIT_REF` — VARCHAR(60), EMPTY (100% null)
- `DATE_CREDIT_APPLIED` — TIMESTAMP, EMPTY (100% null)
- `DATE_CREDIT_RECEIVED` — TIMESTAMP, EMPTY (100% null)
- `OVERRIDE_TAX_CODE` — DECIMAL, EMPTY (100% null)
- `LAST_PAYMENT_DATE` — TIMESTAMP, EMPTY (100% null)
- `FIRST_INV_DATE` — TIMESTAMP, EMPTY (100% null)
- `LAST_INV_DATE` — TIMESTAMP, EMPTY (100% null)
- `BALANCE` — DOUBLE, EMPTY (100% null)
- `TURNOVER_MTD` — DOUBLE, EMPTY (100% null)
- `TURNOVER_YTD` — DOUBLE, EMPTY (100% null)
- `PRIOR_YEAR` — DOUBLE, EMPTY (100% null)
- `BANK_NAME` — VARCHAR(60), EMPTY (100% null)
- `BANK_ADDRESS_1` — VARCHAR(60), EMPTY (100% null)
- `BANK_ADDRESS_2` — VARCHAR(60), EMPTY (100% null)
- `BANK_ADDRESS_3` — VARCHAR(60), EMPTY (100% null)
- `BANK_ADDRESS_4` — VARCHAR(60), EMPTY (100% null)
- `BANK_ADDRESS_5` — VARCHAR(60), EMPTY (100% null)
- `BANK_SORT_CODE` — VARCHAR(10), EMPTY (100% null)
- `BANK_ACCOUNT_NAME` — VARCHAR(60), EMPTY (100% null)
- `BANK_ACCOUNT_NUMBER` — VARCHAR(60), EMPTY (100% null)
- `BANK_IBAN` — VARCHAR(60), EMPTY (100% null)
- `BANK_BIC` — VARCHAR(60), EMPTY (100% null)
- `BANK_ROLLNUMBER` — VARCHAR(60), EMPTY (100% null)
- `BANK_ADDITIONALREF1` — VARCHAR(60), EMPTY (100% null)
- `BANK_ADDITIONALREF2` — VARCHAR(60), EMPTY (100% null)
- `BANK_ADDITIONALREF3` — VARCHAR(60), EMPTY (100% null)
- `DEFAULT_FUND_ID` — INTEGER, EMPTY (100% null)
- `INVOICE_BF` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH1` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH2` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH3` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH4` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH5` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH6` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH7` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH8` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH9` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH10` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH11` — DOUBLE, EMPTY (100% null)
- `INVOICE_MTH12` — DOUBLE, EMPTY (100% null)
- `INVOICE_CF` — DOUBLE, EMPTY (100% null)
- `CREDIT_BF` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH1` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH2` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH3` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH4` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH5` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH6` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH7` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH8` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH9` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH10` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH11` — DOUBLE, EMPTY (100% null)
- `CREDIT_MTH12` — DOUBLE, EMPTY (100% null)
- `CREDIT_CF` — DOUBLE, EMPTY (100% null)
- `PAYMENT_BF` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH1` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH2` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH3` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH4` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH5` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH6` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH7` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH8` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH9` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH10` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH11` — DOUBLE, EMPTY (100% null)
- `PAYMENT_MTH12` — DOUBLE, EMPTY (100% null)
- `PAYMENT_CF` — DOUBLE, EMPTY (100% null)
- `NOTES` — TEXT BLOB, null=99.3%, distinct=1
- `SEND_VIA` — VARCHAR(30), null=99.3%, distinct=1
- `SAGE_SUPPLIER` — INTEGER, null=18.1%, distinct=1
- `INTERNAL` — INTEGER, EMPTY (100% null)
- `EXCLUDE_ADD` — INTEGER, EMPTY (100% null)
- `INACTIVE` — VARCHAR(1), EMPTY (100% null)

### TADATA.SUPPLIER_CONTACTS

- Rows: 15 · Columns: 4
- Constraints: PK: CONTACTNAME, ACCOUNT_REF | FK: (ACCOUNT_REF) → SUPPLIERS.(ACCOUNT_REF)
- Purpose: Supplier contact records linked to SUPPLIERS.ACCOUNT_REF.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `ACCOUNT_REF` — VARCHAR(10), NOT NULL, null=0.0%, distinct=14
- `CONTACTNAME` — VARCHAR(30), NOT NULL, null=0.0%, distinct=9
- `CONTACT_EMAIL` — VARCHAR(200), null=0.0%, distinct=15
- `CONTACT_TEL` — VARCHAR(25), null=73.3%, distinct=4

### TADATA.TRANSCONTROL

- Rows: 8 · Columns: 13
- Constraints: PK: TRANSTYPE
- Purpose: Transaction-type configuration: prefix, current numbering, policies, auto-numbering flags (PK TRANSTYPE).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `TRANSTYPE` — VARCHAR(20), NOT NULL, null=0.0%, distinct=8
- `PREFIX` — VARCHAR(9), null=0.0%, distinct=8
- `CURRENT_VALUE` — INTEGER, null=0.0%, distinct=8
- `SHARE_NUMBER_WITH` — VARCHAR(20), null=50.0%, distinct=1
- `TRANSACTION_MUSTBE` — VARCHAR(20), null=37.5%, distinct=2
- `AUTOINC` — CHAR(1), null=0.0%, distinct=1
- `CAN_BE_ALTERED` — CHAR(1), null=0.0%, distinct=2
- `HAS_CASH_POLICY` — CHAR(1), null=0.0%, distinct=1
- `CAN_BE_CREATED_BY` — INTEGER, null=87.5%, distinct=1
- `CR` — TEXT BLOB, null=87.5%, distinct=1
- `OT` — TEXT BLOB, EMPTY (100% null)
- `ALLOW_ZERO_BALANCE` — VARCHAR(1), EMPTY (100% null)
- `SHOW_MANAGE_TRANS` — INTEGER, null=62.5%, distinct=1

### TADATA.TRANSMODS

- Rows: 512,544 · Columns: 8
- Constraints: PK: MID | FK: (TRANSID) → INVOICE.(TRANSID)
- Purpose: Transaction modification audit trail: MID key, TRANSID FK, modifying user, date/time, line description.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `MID` — INTEGER, NOT NULL, null=0.0%, distinct=512544
- `MODIFIEDBY` — VARCHAR(10), NOT NULL, null=0.0%, distinct=58
- `DATEMODIFIED` — DATE, null=0.0%, distinct=3528
- `TIMEMODIFIED` — TIME, null=0.0%, distinct=38313
- `ACTION` — VARCHAR(70), EMPTY (100% null)
- `INVOICENUMBER` — VARCHAR(20), EMPTY (100% null)
- `LINEDESCRIPTION` — VARCHAR(250), null=0.0%, distinct=143185
- `TRANSID` — INTEGER, NOT NULL, null=0.0%, distinct=95826

### TADATA.TRANS_PAYMENTS

- Rows: 105,443 · Columns: 9
- Constraints: PK: PID | FK: (TRANSID) → INVOICE.(TRANSID)
- Purpose: Payment transactions/allocations linked to INVOICE.TRANSID; amount, method, reference, payment date/user.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `TRANSID` — INTEGER, NOT NULL, null=0.0%, distinct=97906
- `AMOUNTPAID` — DOUBLE, null=0.0%, distinct=15324
- `PAYMENT_METHOD` — VARCHAR(30), NOT NULL, null=0.0%, distinct=4
- `PAYMENT_REF` — VARCHAR(50), NOT NULL, null=0.0%, distinct=8951
- `PAYMENT_DATE` — DATE, null=0.0%, distinct=3529
- `USERID` — VARCHAR(4), null=0.0%, distinct=32
- `DATE_ALLOCATED` — DATE, EMPTY (100% null)
- `PID` — INTEGER, NOT NULL, null=0.0%, distinct=105443
- `PAYMENT_TIME` — TIMESTAMP, null=0.0%, distinct=105411

### TADATA.USERS

- Rows: 14 · Columns: 20
- Constraints: PK: USERID
- Purpose: Application users: user ID, password fields, contact fields, permission flags/roles (PK USERID).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `USERID` — VARCHAR(15), NOT NULL, null=0.0%, distinct=14
- `PASS` — VARCHAR(25), null=0.0%, distinct=14
- `EMAIL` — VARCHAR(100), null=42.9%, distinct=8
- `TEL` — VARCHAR(30), null=57.1%, distinct=3
- `MOBILE` — VARCHAR(30), null=85.7%, distinct=2
- `CHANGESTOCK` — INTEGER, null=28.6%, distinct=1
- `PROGRAM_OPTIONS` — INTEGER, EMPTY (100% null)
- `OVERRIDE_DISCOUNTS` — INTEGER, null=71.4%, distinct=2
- `OVERRIDE_PRICES` — INTEGER, null=71.4%, distinct=2
- `CHANGE_CUSTOMER_INFO` — INTEGER, null=28.6%, distinct=1
- `FIRSTNAME` — VARCHAR(120), null=7.1%, distinct=11
- `LASTNAME` — VARCHAR(230), null=28.6%, distinct=9
- `SYSTEM_ADMIN` — INTEGER, null=0.0%, distinct=2
- `MANAGE_ORDERS` — INTEGER, null=0.0%, distinct=2
- `USER_FAX` — VARCHAR(70), EMPTY (100% null)
- `TEST` — VARCHAR(20), EMPTY (100% null)
- `CAN_POST` — DECIMAL, null=0.0%, distinct=2
- `VIEW_MANAGEMENT_REPORTS` — INTEGER, null=57.1%, distinct=2
- `MANAGE_DEL` — INTEGER, null=85.7%, distinct=2
- `MANAGE_CASH` — INTEGER, null=85.7%, distinct=2

## 4. Detailed active-table schema — STOCKDB.FDB

### STOCKDB.DISCOUNTRATINGS

- Rows: 4 · Columns: 1
- Constraints: PK: DISCCAT
- Purpose: Discount category lookup (DISCCAT key).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `DISCCAT` — VARCHAR(50), NOT NULL, null=0.0%, distinct=4

### STOCKDB.GLASSCAT

- Rows: 1 · Columns: 1
- Constraints: PK: GLASSCAT
- Purpose: Glass category lookup (GLASSCAT key).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `GLASSCAT` — VARCHAR(70), NOT NULL, null=0.0%, distinct=1

### STOCKDB.IBE$VDS

- Rows: 1 · Columns: 1
- Constraints: PK: none declared
- Purpose: Single-row system/config record (FICHIERSVDS text).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `FICHIERSVDS` — VARCHAR(240), null=0.0%, distinct=1

### STOCKDB.PRICELIST

- Rows: 160 · Columns: 6
- Constraints: PK: PRICELISTID | FK: (PRICELISTCATAGORY) → PRICELISTCATAGORIES.(PRICELISTCATAGORY)
- Purpose: Price-list headers (PRICELISTID key; category FK; heading).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `PRICELISTID` — INTEGER, NOT NULL, null=0.0%, distinct=160
- `PRICELISTCATAGORY` — VARCHAR(50), null=0.0%, distinct=1
- `LISTHEADING` — VARCHAR(50), null=0.0%, distinct=160
- `LISTDATELAST` — TIMESTAMP, EMPTY (100% null)
- `LISTALPHA` — VARCHAR(4), EMPTY (100% null)
- `NUMPART` — INTEGER, EMPTY (100% null)

### STOCKDB.PRICELISTCATAGORIES

- Rows: 1 · Columns: 1
- Constraints: PK: PRICELISTCATAGORY
- Purpose: Price-list category lookup (PRICELISTCATAGORY key).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `PRICELISTCATAGORY` — VARCHAR(70), NOT NULL, null=0.0%, distinct=1

### STOCKDB.PRICELISTDETAILS

- Rows: 230,897 · Columns: 50
- Constraints: PK: PRODCODE | FK: (SUBCATAGORYID) → PRICELISTSUBCATAGORIES.(SUBCATAGORYID)
- Purpose: Product catalogue and price/cost master (PRODCODE key; SUBCATAGORYID FK). Populated core fields: EXVAT (gross sell list), COST_PRICE (maintained cost), MIN_PRICE, PRICELASTCHANGED, QTY_IN_STOCK sparse, MAN_CODE, DESCRIPTION.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `MSAUTONUM` — INTEGER, NOT NULL, null=0.0%, distinct=346
- `SUBCATAGORYID` — INTEGER, null=0.0%, distinct=1322
- `LTYPE` — VARCHAR(1), EMPTY (100% null)
- `LALPHA` — VARCHAR(2), EMPTY (100% null)
- `TRADE` — DOUBLE, EMPTY (100% null)
- `DISCRATE` — DOUBLE, EMPTY (100% null)
- `EXVAT` — DOUBLE, null=0.0%, distinct=38663
- `THUMBNAIL` — TEXT BLOB, EMPTY (100% null)
- `LASTMODIFIED` — DATE, EMPTY (100% null)
- `QTY_IN_STOCK` — INTEGER, null=94.0%, distinct=837
- `RE_ORDER_LEVEL` — INTEGER, EMPTY (100% null)
- `IMAGETYPE` — VARCHAR(5), EMPTY (100% null)
- `TAX_CODE` — VARCHAR(3), NOT NULL, null=0.0%, distinct=1
- `COST_PRICE` — DOUBLE, null=0.0%, distinct=32470
- `PREFERED_SUPPLIERID` — VARCHAR(8), EMPTY (100% null)
- `MINIMUM_SALE_PRICE` — DOUBLE, EMPTY (100% null)
- `ITEMDISCSET` — INTEGER, null=95.3%, distinct=2
- `CATDISCSET` — INTEGER, null=45.6%, distinct=2
- `CUSTDISCSET` — INTEGER, null=87.7%, distinct=3
- `SPECIAL_DISC_SET` — INTEGER, null=95.4%, distinct=2
- `MODIFIEDBY` — VARCHAR(4), EMPTY (100% null)
- `WEIGHT_PER` — FLOAT, EMPTY (100% null)
- `SHOW_FOR_PROCESSING` — INTEGER, EMPTY (100% null)
- `MEASUREDIN` — VARCHAR(20), null=95.4%, distinct=2
- `MINIMUM_QTY` — FLOAT, EMPTY (100% null)
- `ORDERED_IN` — VARCHAR(100), EMPTY (100% null)
- `PRODCODE` — VARCHAR(30), NOT NULL, null=0.0%, distinct=230897
- `MAN_CODE` — VARCHAR(30), null=0.0%, distinct=230105
- `MIN_PRICE` — DOUBLE, null=0.0%, distinct=35099
- `ADD_TO_STOCK_LIST` — INTEGER, EMPTY (100% null)
- `SO` — FLOAT, EMPTY (100% null)
- `PRINT_ORDER` — FLOAT, EMPTY (100% null)
- `FILTERNAME` — VARCHAR(70), EMPTY (100% null)
- `DESCRIPTION` — VARCHAR(250), null=0.0%, distinct=230845
- `PRICE_PER_BOX` — DOUBLE, EMPTY (100% null)
- `ITEM_NOTE` — VARCHAR(150), EMPTY (100% null)
- `INHERIT_DISCOUNT` — VARCHAR(3), EMPTY (100% null)
- `SPECIAL_RATE_SET` — INTEGER, EMPTY (100% null)
- `BOXSIZE` — FLOAT, EMPTY (100% null)
- `LOCATION` — VARCHAR(50), EMPTY (100% null)
- `OLDQ` — FLOAT, null=99.1%, distinct=79
- `ONORDER` — FLOAT, EMPTY (100% null)
- `ON_ORDER` — INTEGER, EMPTY (100% null)
- `SHOW_BARCODE` — INTEGER, EMPTY (100% null)
- `DUEDATE` — DATE, EMPTY (100% null)
- `ADJUSTLEVEL` — INTEGER, EMPTY (100% null)
- `THICKNESS` — FLOAT, EMPTY (100% null)
- `STOCKCHECKDATE` — DATE, EMPTY (100% null)
- `PRICELASTCHANGED` — DATE, null=18.5%, distinct=179
- `HIDE_LABEL` — INTEGER, EMPTY (100% null)

### STOCKDB.PRICELISTSUBCATAGORIES

- Rows: 1,325 · Columns: 22
- Constraints: PK: SUBCATAGORYID | FK: (PRICELISTID) → PRICELIST.(PRICELISTID)
- Purpose: Subcategory taxonomy (SUBCATAGORYID key; PRICELISTID FK; SUBCATTITLE populated).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `SUBCATAGORYID` — INTEGER, NOT NULL, null=0.0%, distinct=1325
- `PRICELISTID` — INTEGER, null=0.0%, distinct=160
- `MAINCATTYPE` — VARCHAR(10), EMPTY (100% null)
- `SUBCATTITLE` — VARCHAR(100), null=0.0%, distinct=1212
- `MEASUREDIN` — VARCHAR(20), null=99.5%, distinct=1
- `LASTMODIFIED` — DATE, EMPTY (100% null)
- `LISTALPHA` — VARCHAR(10), EMPTY (100% null)
- `NUMPART` — INTEGER, EMPTY (100% null)
- `MINIMUM_QTY` — FLOAT, EMPTY (100% null)
- `SHOW_FOR_PROCESSING` — INTEGER, EMPTY (100% null)
- `DEFAULT_WEIGHT_PER` — FLOAT, EMPTY (100% null)
- `APPLY_HANDLING_ADJUSTMENTS` — INTEGER, EMPTY (100% null)
- `ORDERED_IN` — VARCHAR(100), EMPTY (100% null)
- `PREFERED_SUPPLIERID` — VARCHAR(8), EMPTY (100% null)
- `MIN_PRICE` — DOUBLE, EMPTY (100% null)
- `ADD_TO_STOCK_LIST` — INTEGER, EMPTY (100% null)
- `NOTE` — TEXT BLOB, EMPTY (100% null)
- `EXCLUDEQC` — INTEGER, EMPTY (100% null)
- `PRICEWARNDAYS` — FLOAT, EMPTY (100% null)
- `PRICEREDDAYS` — FLOAT, EMPTY (100% null)
- `STOCKWARNDAYS` — FLOAT, EMPTY (100% null)
- `STOCKREDDAYS` — FLOAT, EMPTY (100% null)

### STOCKDB.PROC_CAT_DISC

- Rows: 84 · Columns: 6
- Constraints: PK: CAT, DISCCAT
- Purpose: Category-level discount rules keyed by CAT+DISCCAT (DISCOUNT populated).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `CAT` — VARCHAR(50), NOT NULL, null=0.0%, distinct=21
- `DISCCAT` — VARCHAR(50), NOT NULL, null=0.0%, distinct=9
- `LASTMODIFIED` — TIMESTAMP, EMPTY (100% null)
- `MODIFIEDBY` — VARCHAR(4), EMPTY (100% null)
- `DISCOUNT` — FLOAT, null=0.0%, distinct=13
- `TARGETPRICE` — FLOAT, EMPTY (100% null)

### STOCKDB.P_CAT_SPECIAL_DISCOUNTS

- Rows: 2 · Columns: 4
- Constraints: PK: ACCOUNT_REF, CAT
- Purpose: Account-level category special discounts keyed by ACCOUNT_REF+CAT (DISCOUNT populated; TARGETPRICE empty).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `ACCOUNT_REF` — VARCHAR(10), NOT NULL, null=0.0%, distinct=2
- `CAT` — VARCHAR(50), NOT NULL, null=0.0%, distinct=2
- `DISCOUNT` — FLOAT, null=0.0%, distinct=2
- `TARGETPRICE` — FLOAT, EMPTY (100% null)

### STOCKDB.SPECIAL_PROC_DISCOUNTS

- Rows: 1 · Columns: 6
- Constraints: PK: CUSTID, PRODCODE
- Purpose: Account/product special discount rules keyed by CUSTID+PRODCODE (DISCOUNT populated).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `CUSTID` — VARCHAR(10), NOT NULL, null=0.0%, distinct=1
- `PRODCODE` — VARCHAR(10), NOT NULL, null=0.0%, distinct=1
- `DISCOUNT` — DOUBLE, null=0.0%, distinct=1
- `LASTMODIFIED` — TIMESTAMP, EMPTY (100% null)
- `MODIFIEDBY` — VARCHAR(4), EMPTY (100% null)
- `TARGETPRICE` — FLOAT, EMPTY (100% null)

### STOCKDB.SPECIAL_STOCK_DISCOUNTS

- Rows: 254 · Columns: 7
- Constraints: PK: CUSTID, PRODCODE
- Purpose: Account/product stock special discount rules keyed by CUSTID+PRODCODE (DISCOUNT and DESCRIPTION populated).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `CUSTID` — VARCHAR(10), NOT NULL, null=0.0%, distinct=43
- `PRODCODE` — VARCHAR(30), NOT NULL, null=0.0%, distinct=197
- `DISCOUNT` — DOUBLE, null=0.0%, distinct=67
- `LASTMODIFIED` — TIMESTAMP, EMPTY (100% null)
- `MODIFIEDBY` — VARCHAR(4), EMPTY (100% null)
- `DESCRIPTION` — VARCHAR(50), EMPTY (100% null)
- `TARGETPRICE` — FLOAT, EMPTY (100% null)

### STOCKDB.STOCKITEMDISCOUNTS

- Rows: 697 · Columns: 7
- Constraints: PK: PRODCODE, DISCCAT | FK: (DISCCAT) → DISCOUNTRATINGS.(DISCCAT)
- Purpose: Item-level discount rules by PRODCODE+DISCCAT; FK DISCCAT → DISCOUNTRATINGS.DISCCAT (DISCOUNT populated; AMOUNT empty).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `PRODCODE` — VARCHAR(30), NOT NULL, null=0.0%, distinct=544
- `DISCCAT` — VARCHAR(50), NOT NULL, null=0.0%, distinct=4
- `DISCOUNT` — DOUBLE, null=0.1%, distinct=79
- `AMOUNT` — DOUBLE, EMPTY (100% null)
- `LASTMODIFIED` — TIMESTAMP, EMPTY (100% null)
- `MODIFIEDBY` — VARCHAR(4), EMPTY (100% null)
- `TARGETPRICE` — FLOAT, EMPTY (100% null)

### STOCKDB.STOCK_CAT_DISC

- Rows: 2,496 · Columns: 7
- Constraints: PK: CATID, DISCCAT | FK: (CATID) → PRICELISTSUBCATAGORIES.(SUBCATAGORYID)
- Purpose: Category-level discount rules by CATID+DISCCAT; FK CATID → PRICELISTSUBCATAGORIES.SUBCATAGORYID (DISCOUNT populated).

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `CAT` — VARCHAR(50), NOT NULL, null=0.0%, distinct=573
- `DISCCAT` — VARCHAR(50), NOT NULL, null=0.0%, distinct=4
- `LASTMODIFIED` — TIMESTAMP, EMPTY (100% null)
- `MODIFIEDBY` — VARCHAR(4), EMPTY (100% null)
- `DISCOUNT` — FLOAT, null=0.0%, distinct=40
- `CATID` — INTEGER, NOT NULL, null=0.0%, distinct=641
- `TARGETPRICE` — FLOAT, EMPTY (100% null)

### STOCKDB.S_CAT_SPECIAL_DISCOUNTS

- Rows: 374 · Columns: 5
- Constraints: PK: ACCOUNT_REF, CATID | FK: (CATID) → PRICELISTSUBCATAGORIES.(SUBCATAGORYID)
- Purpose: Account-level category special discounts by ACCOUNT_REF+CATID; FK CATID → PRICELISTSUBCATAGORIES.SUBCATAGORYID.

Columns (`NOT NULL` is schema-enforced; `EMPTY` = 100% null in this copy; null% / distinct are aggregate statistics):

- `ACCOUNT_REF` — VARCHAR(10), NOT NULL, null=0.0%, distinct=127
- `CAT` — VARCHAR(50), NOT NULL, null=0.0%, distinct=65
- `DISCOUNT` — FLOAT, null=0.0%, distinct=31
- `CATID` — INTEGER, NOT NULL, null=0.0%, distinct=68
- `TARGETPRICE` — FLOAT, EMPTY (100% null)

## 5. Empty/unpopulated tables (schema retained)

### TADATA.FDB — 38 tables with 0 rows

### TADATA.ACCSETTINGS — 0 rows · 5 columns

- Constraints: PK: none declared | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `SMTPSERVER` — VARCHAR(100)
- `DEFAULTREPLY` — VARCHAR(120)
- `SMTPPORT` — INTEGER
- `EU` — VARCHAR(120)
- `EP` — VARCHAR(30)

### TADATA.ADMIN_SCRIPTS — 0 rows · 4 columns

- Constraints: PK: SCRIPT_NAME | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `SCRIPT_NAME` — VARCHAR(100), NOT NULL
- `DATABASE` — VARCHAR(50), NOT NULL
- `SQL_DATA` — VARCHAR(250), NOT NULL
- `LAST_RAN` — TIMESTAMP

### TADATA.BATCHPRINT — 0 rows · 7 columns

- Constraints: PK: TRANSID | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `TRANSID` — INTEGER, NOT NULL
- `DATABASEPATH` — VARCHAR(200)
- `DATABASENAME` — VARCHAR(100)
- `DESTINATION` — VARCHAR(70)
- `DEVICENAME` — VARCHAR(150), NOT NULL
- `EMAILADDRESS` — VARCHAR(200)
- `DUPLICATE` — INTEGER

### TADATA.CREG — 0 rows · 18 columns

- Constraints: PK: none declared | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `CN` — VARCHAR(150)
- `A1` — VARCHAR(100)
- `A2` — VARCHAR(100)
- `T` — VARCHAR(70)
- `PC` — VARCHAR(10)
- `TEL` — VARCHAR(25)
- `FAX` — VARCHAR(25)
- `E` — VARCHAR(80)
- `W` — VARCHAR(100)
- `CLAB` — VARCHAR(4)
- `CREGNO` — VARCHAR(80)
- `VATNO` — VARCHAR(80)
- `TEL2` — VARCHAR(150)
- `REG1TITLE` — VARCHAR(200)
- `REG1` — VARCHAR(150)
- `REG2` — VARCHAR(150)
- `REG2TITLE` — VARCHAR(200)
- `VAT_REGISTERED` — DECIMAL

### TADATA.CUSTOMERS_IMPORTED — 0 rows · 109 columns

- Constraints: PK: none declared | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `ACCOUNT_REF` — VARCHAR(8)
- `NAME` — VARCHAR(60)
- `ADDRESS_1` — VARCHAR(60)
- `ADDRESS_2` — VARCHAR(60)
- `ADDRESS_3` — VARCHAR(60)
- `ADDRESS_4` — VARCHAR(60)
- `ADDRESS_5` — VARCHAR(60)
- `C_ADDRESS_1` — VARCHAR(60)
- `C_ADDRESS_2` — VARCHAR(60)
- `C_ADDRESS_3` — VARCHAR(60)
- `C_ADDRESS_4` — VARCHAR(60)
- `C_ADDRESS_5` — VARCHAR(60)
- `CONTACT_NAME` — VARCHAR(30)
- `TELEPHONE` — VARCHAR(30)
- `TELEPHONE_2` — VARCHAR(30)
- `FAX` — VARCHAR(30)
- `E_MAIL` — VARCHAR(255)
- `WEB_ADDRESS` — VARCHAR(255)
- `TRADE_CONTACT` — VARCHAR(30)
- `DEL_NAME` — VARCHAR(60)
- `DEL_ADDRESS_1` — VARCHAR(60)
- `DEL_ADDRESS_2` — VARCHAR(60)
- `DEL_ADDRESS_3` — VARCHAR(60)
- `DEL_ADDRESS_4` — VARCHAR(60)
- `DEL_ADDRESS_5` — VARCHAR(60)
- `DEL_CONTACT_NAME` — VARCHAR(30)
- `DEL_TELEPHONE` — VARCHAR(30)
- `DEL_FAX` — VARCHAR(30)
- `ANALYSIS_1` — VARCHAR(30)
- `ANALYSIS_2` — VARCHAR(30)
- `ANALYSIS_3` — VARCHAR(30)
- `DEPT_NUMBER` — DECIMAL
- `DEPT_NAME` — VARCHAR(30)
- `STATUS_NUMBER` — DECIMAL
- `STATUS_TEXT` — VARCHAR(60)
- `DEF_TAX_CODE` — VARCHAR(3)
- `DEF_NOM_CODE` — VARCHAR(8)
- `VAT_REG_NUMBER` — VARCHAR(30)
- `CURRENCY` — DECIMAL
- `COUNTRY_CODE` — VARCHAR(2)
- `DISCOUNT_TYPE` — DECIMAL
- `DISCOUNT_RATE` — DOUBLE
- `PRICING_REF` — VARCHAR(8)
- `SETTLEMENT_DISC_RATE` — DOUBLE
- `SETTLEMENT_DUE_DAYS` — DECIMAL
- `PAYMENT_DUE_DAYS` — DECIMAL
- `CREDIT_LIMIT` — DOUBLE
- `ACCOUNT_ON_HOLD` — DECIMAL
- `TERMS` — VARCHAR(30)
- `RESTRICT_MAIL` — DECIMAL
- `TERMS_AGREED` — DECIMAL
- `DATE_ACCOUNT_OPENED` — TIMESTAMP
- `DATE_NEXT_CREDIT` — TIMESTAMP
- `DATE_LAST_CREDIT` — TIMESTAMP
- `CAN_CHARGE` — DECIMAL
- `BUREAU_CODE` — DECIMAL
- `CREDIT_REF` — VARCHAR(60)
- `DATE_CREDIT_APPLIED` — TIMESTAMP
- `DATE_CREDIT_RECEIVED` — TIMESTAMP
- `OVERRIDE_TAX_CODE` — DECIMAL
- `LAST_PAYMENT_DATE` — TIMESTAMP
- `FIRST_INV_DATE` — TIMESTAMP
- `LAST_INV_DATE` — TIMESTAMP
- `BALANCE` — DOUBLE
- `TURNOVER_MTD` — DOUBLE
- `TURNOVER_YTD` — DOUBLE
- `PRIOR_YEAR` — DOUBLE
- `INVOICE_BF` — DOUBLE
- `INVOICE_MTH1` — DOUBLE
- `INVOICE_MTH2` — DOUBLE
- `INVOICE_MTH3` — DOUBLE
- `INVOICE_MTH4` — DOUBLE
- `INVOICE_MTH5` — DOUBLE
- `INVOICE_MTH6` — DOUBLE
- `INVOICE_MTH7` — DOUBLE
- `INVOICE_MTH8` — DOUBLE
- `INVOICE_MTH9` — DOUBLE
- `INVOICE_MTH10` — DOUBLE
- `INVOICE_MTH11` — DOUBLE
- `INVOICE_MTH12` — DOUBLE
- `INVOICE_CF` — DOUBLE
- `CREDIT_BF` — DOUBLE
- `CREDIT_MTH1` — DOUBLE
- `CREDIT_MTH2` — DOUBLE
- `CREDIT_MTH3` — DOUBLE
- `CREDIT_MTH4` — DOUBLE
- `CREDIT_MTH5` — DOUBLE
- `CREDIT_MTH6` — DOUBLE
- `CREDIT_MTH7` — DOUBLE
- `CREDIT_MTH8` — DOUBLE
- `CREDIT_MTH9` — DOUBLE
- `CREDIT_MTH10` — DOUBLE
- `CREDIT_MTH11` — DOUBLE
- `CREDIT_MTH12` — DOUBLE
- `CREDIT_CF` — DOUBLE
- `PAYMENT_BF` — DOUBLE
- `PAYMENT_MTH1` — DOUBLE
- `PAYMENT_MTH2` — DOUBLE
- `PAYMENT_MTH3` — DOUBLE
- `PAYMENT_MTH4` — DOUBLE
- `PAYMENT_MTH5` — DOUBLE
- `PAYMENT_MTH6` — DOUBLE
- `PAYMENT_MTH7` — DOUBLE
- `PAYMENT_MTH8` — DOUBLE
- `PAYMENT_MTH9` — DOUBLE
- `PAYMENT_MTH10` — DOUBLE
- `PAYMENT_MTH11` — DOUBLE
- `PAYMENT_MTH12` — DOUBLE
- `PAYMENT_CF` — DOUBLE

### TADATA.CUSTWEBSITES — 0 rows · 4 columns

- Constraints: PK: ID | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `ID` — INTEGER, NOT NULL
- `CUSTOMERID` — VARCHAR(15)
- `WEBADDRESS` — TEXT BLOB
- `WEBADDREDIT` — VARCHAR(50)

### TADATA.DATE_RESTRICTIONS — 0 rows · 3 columns

- Constraints: PK: RESTRICTED_DATE | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `RESTRICTED_DATE` — DATE, NOT NULL
- `RESTRICTED_FOR` — VARCHAR(30), NOT NULL
- `RESTRICTED_REASON` — VARCHAR(100), NOT NULL

### TADATA.DEFAULT_VIEW — 0 rows · 1 columns

- Constraints: PK: DOCTYPE | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `DOCTYPE` — VARCHAR(30), NOT NULL

### TADATA.EMAILPROFILES — 0 rows · 6 columns

- Constraints: PK: ACCOUNTNAME | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `SERVER` — VARCHAR(130), NOT NULL
- `PORT` — VARCHAR(100)
- `ACCOUNTNAME` — VARCHAR(100), NOT NULL
- `USERNAME` — VARCHAR(130), NOT NULL
- `PASS` — VARCHAR(100), NOT NULL
- `EMAIL` — VARCHAR(150), NOT NULL

### TADATA.EMAIL_TEMPLATES — 0 rows · 4 columns

- Constraints: PK: TEMPLATE_ID | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `TRANS_TYPE` — VARCHAR(100)
- `DEFAULT_SUBJECT` — VARCHAR(120)
- `MSG_BODY` — TEXT BLOB
- `TEMPLATE_ID` — VARCHAR(20), NOT NULL

### TADATA.FAXLIST — 0 rows · 3 columns

- Constraints: PK: ID | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `ID` — INTEGER, NOT NULL
- `STATUS` — VARCHAR(20)
- `FAXDATA` — TEXT BLOB

### TADATA.FINANCIALRECORDS — 0 rows · 3 columns

- Constraints: PK: DESCRIPTION, TRANSTYPE | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `DESCRIPTION` — VARCHAR(150), NOT NULL
- `TRANSTYPE` — VARCHAR(1), NOT NULL
- `AMOUNT` — FLOAT

### TADATA.IBE$AUTO_FIELDS — 0 rows · 6 columns

- Constraints: PK: NOMTABLE, NOMCHAMP | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `NOMTABLE` — CHAR(93), NOT NULL
- `NOMCHAMP` — CHAR(93), NOT NULL
- `NOMTRIGGER` — CHAR(93)
- `NOMGENERATOR` — CHAR(93)
- `VALEURINIT` — INTEGER
- `STEP` — DECIMAL

### TADATA.IBE$CATEGS — 0 rows · 3 columns

- Constraints: PK: CATEGORIGINE | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `CATEGORIGINE` — CHAR(31), NOT NULL
- `CATEGROLE` — CHAR(31)
- `CATEGCOMPOSE` — VARCHAR(320)

### TADATA.IBE$CHAMPS — 0 rows · 3 columns

- Constraints: PK: MNEMO | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `MNEMO` — CHAR(31), NOT NULL
- `CATEGORIGINE` — CHAR(31)
- `TYPECHAMP` — CHAR(1)

### TADATA.IBE$DOC — 0 rows · 2 columns

- Constraints: PK: NUMDOC | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `NUMDOC` — CHAR(15), NOT NULL
- `NOMDOC` — VARCHAR(50)

### TADATA.IBE$DOC_ATTRIBUTS — 0 rows · 3 columns

- Constraints: PK: NUMDOC, MNEMO | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `NUMDOC` — CHAR(15), NOT NULL
- `MNEMO` — CHAR(31), NOT NULL
- `CALCUL` — VARCHAR(80)

### TADATA.IBE$DOC_RELATIONS — 0 rows · 5 columns

- Constraints: PK: NUMDOC, CATEGSOURCE, CATEGBUT | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `NUMDOC` — CHAR(15), NOT NULL
- `CATEGSOURCE` — CHAR(31), NOT NULL
- `CATEGBUT` — CHAR(31), NOT NULL
- `OCCSOURCE` — CHAR(1)
- `OCCBUT` — CHAR(1)

### TADATA.IBE$SCHEMA_BD — 0 rows · 7 columns

- Constraints: PK: none declared | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `CODE` — CHAR(1)
- `NOMTABLE` — VARCHAR(31)
- `TOP_TB` — VARCHAR(31)
- `L_TB` — INTEGER
- `W_TB` — INTEGER
- `H_TB` — INTEGER
- `DR_TB` — CHAR(1)

### TADATA.IBE$WORK_TABLES — 0 rows · 9 columns

- Constraints: PK: none declared | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `NOMTABLE` — CHAR(31), NOT NULL
- `NOMCHAMP` — CHAR(31), NOT NULL
- `DESCRIPTION` — TEXT BLOB
- `DOMAINE` — VARCHAR(70)
- `CLE` — CHAR(1)
- `NOTNULL` — CHAR(1)
- `REFTABLE` — CHAR(31)
- `REFCHAMP` — CHAR(31)
- `WROLE` — CHAR(1)

### TADATA.INTERNAL_PROCESS — 0 rows · 1 columns

- Constraints: PK: PROCESSDESC | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `PROCESSDESC` — VARCHAR(150), NOT NULL

### TADATA.INVNUMBERS — 0 rows · 9 columns

- Constraints: PK: none declared | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `INVOICEID` — INTEGER
- `CREDITID` — INTEGER
- `QUOTEID` — INTEGER
- `INVOICE_PREFIX` — VARCHAR(10)
- `CREDIT_PREFIX` — VARCHAR(10)
- `QUOTE_PREFIX` — VARCHAR(10)
- `AUTOGEN_INVOICE_NUM` — DECIMAL
- `AUTOGEN_CREDIT_NUM` — DECIMAL
- `AUTOGEN_QUOTE_NUM` — DECIMAL

### TADATA.JOBSTATUSMESSAGES — 0 rows · 2 columns

- Constraints: PK: JOB_STATUS | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `JOB_STATUS` — VARCHAR(80), NOT NULL
- `COMPLETE_STATUS` — VARCHAR(3)

### TADATA.LABELMESSAGES — 0 rows · 1 columns

- Constraints: PK: MESSAGE | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `MESSAGE` — VARCHAR(250), NOT NULL

### TADATA.MAPDETAILS — 0 rows · 3 columns

- Constraints: PK: MAPNAME, SOURCEFIELD, DESTFIELD | FK: (MAPNAME) → FIELDMAPTABLE.(MAPNAME) | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `MAPNAME` — VARCHAR(20), NOT NULL
- `SOURCEFIELD` — VARCHAR(180), NOT NULL
- `DESTFIELD` — VARCHAR(180), NOT NULL

### TADATA.PROCESS_LIST — 0 rows · 3 columns

- Constraints: PK: PROCCODE, WATCH_LIST_ID | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `PROCCODE` — VARCHAR(8), NOT NULL
- `STATION_ID` — VARCHAR(100)
- `WATCH_LIST_ID` — VARCHAR(100), NOT NULL

### TADATA.PROCESS_SUMMARY — 0 rows · 4 columns

- Constraints: PK: none declared | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `TRANSID` — INTEGER
- `STATION_ID` — VARCHAR(100)
- `COLLECT_DELIVER_DATE` — DATE
- `CUSTNAME` — VARCHAR(200)

### TADATA.PROCINVITEM — 0 rows · 22 columns

- Constraints: PK: ID | FK: (LINEID) → INVOICEDETAILS.(LINEID) | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `ID` — INTEGER, NOT NULL
- `LINEID` — INTEGER
- `PROCCODE` — VARCHAR(8)
- `DESCRIPTION` — VARCHAR(80)
- `QTY` — DOUBLE
- `AL` — DOUBLE
- `UNIT` — VARCHAR(5)
- `PRICE` — DOUBLE
- `BEFOREDISC` — DOUBLE
- `DISC` — DOUBLE
- `NET` — DOUBLE
- `VATRATE` — INTEGER
- `NONSTANDARD` — DECIMAL
- `GLASSINVITEM` — INTEGER
- `VATTOT` — FLOAT
- `TAXCODE` — VARCHAR(3)
- `PROCCAT` — VARCHAR(30)
- `PROCESS_STATUS` — FLOAT
- `PCB` — VARCHAR(15)
- `INTERNAL` — INTEGER
- `DPC` — TIMESTAMP
- `PROMPT_PLACEMENT` — INTEGER

### TADATA.PROCINVITEM_PRINT — 0 rows · 16 columns

- Constraints: PK: ID | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `ID` — INTEGER, NOT NULL
- `LINEID` — INTEGER
- `PROCCODE` — VARCHAR(8)
- `DESCRIPTION` — VARCHAR(80)
- `QTY` — DOUBLE
- `AL` — DOUBLE
- `UNIT` — VARCHAR(5)
- `PRICE` — DOUBLE
- `BEFOREDISC` — DOUBLE
- `DISC` — DOUBLE
- `NET` — DOUBLE
- `VATRATE` — INTEGER
- `NONSTANDARD` — DECIMAL
- `GLASSINVITEM` — INTEGER
- `VATTOT` — FLOAT
- `TAXCODE` — VARCHAR(3)

### TADATA.PROGDEFS — 0 rows · 11 columns

- Constraints: PK: none declared | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `REVID` — DOUBLE
- `REVDATE` — TIMESTAMP
- `INSTALLDIR` — VARCHAR(100)
- `DBPATH` — VARCHAR(100)
- `MACHINEID` — VARCHAR(2)
- `LASTINVOICEPOSTED` — VARCHAR(9)
- `SAGEODBC` — VARCHAR(100)
- `USE_SAGE` — DECIMAL
- `CSV_PATH` — VARCHAR(200)
- `DEFAULT_DEST_FOR_INVOICES` — VARCHAR(50)
- `DEFAULT_DOC_TYPE` — VARCHAR(50)

### TADATA.REGISTERED_STATIONS — 0 rows · 2 columns

- Constraints: PK: STATIONID | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `STATIONID` — VARCHAR(10), NOT NULL
- `STATION_DESCRIPTION` — VARCHAR(100)

### TADATA.STOCKLOCATIONS — 0 rows · 1 columns

- Constraints: PK: LOCATION | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `LOCATION` — VARCHAR(150), NOT NULL

### TADATA.STOCK_AUDIT — 0 rows · 10 columns

- Constraints: PK: none declared | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `STOCKCODE` — VARCHAR(20)
- `MAN_CODE` — VARCHAR(30)
- `DESCRIPTION` — VARCHAR(250)
- `QTY` — FLOAT
- `USER_ID` — VARCHAR(20)
- `DIRECTION` — VARCHAR(10)
- `DATE_RECORDED` — DATE
- `TIME_RECORDED` — TIME
- `QTY_IN_STOCK` — FLOAT
- `OLDQ` — FLOAT

### TADATA.SUPNOTES — 0 rows · 4 columns

- Constraints: PK: none declared | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `ID` — INTEGER
- `SNACCOUNT` — VARCHAR(8)
- `NOTEDATE` — TIMESTAMP
- `NOTES` — TEXT BLOB

### TADATA.SUPPLIER_DETAILS — 0 rows · 17 columns

- Constraints: PK: ID | FK: (SUPPLIER_ORDERID) → SUPPLIER_ORDER.(SUPPLIER_ORDERID) | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `ID` — INTEGER, NOT NULL
- `SUPPLIER_ORDERID` — INTEGER, NOT NULL
- `CODE` — VARCHAR(10)
- `DESCRIPTION` — VARCHAR(150)
- `COST` — FLOAT
- `DISCOUNT` — FLOAT
- `RETAIL` — FLOAT
- `QTY` — INTEGER
- `QTY_REQUIRED` — INTEGER
- `SUP_INV_REF` — VARCHAR(50)
- `RECIEVED` — DECIMAL
- `DATE_PLACED` — DATE
- `DATE_REORDERED` — DATE
- `REQUIRED_BY` — DATE
- `DATE_EXPECTED` — DATE
- `NOTES` — TEXT BLOB
- `CUST_TRANSID` — INTEGER

### TADATA.SUPPLIER_ORDER — 0 rows · 10 columns

- Constraints: PK: SUPPLIER_ORDERID | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `SUPPLIER_ORDERID` — INTEGER, NOT NULL
- `SUPPLIERID` — VARCHAR(10), NOT NULL
- `ATTN` — VARCHAR(50)
- `DATE_PLACED` — DATE
- `PLACEDBY` — VARCHAR(10)
- `NOTES` — TEXT BLOB
- `DATE_COMPLETED` — DATE
- `REQUIREDBY` — DATE
- `FOR_CUSTOMER_ORDER` — CHAR(1)
- `ORDER_SENT` — CHAR(1)

### TADATA.WATCH_EXCLUSIONS — 0 rows · 2 columns

- Constraints: PK: none declared | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `STOCKCODE` — VARCHAR(50), NOT NULL
- `STATION_ID` — VARCHAR(100)

### TADATA.WATCH_LIST — 0 rows · 2 columns

- Constraints: PK: WATCH_LIST_ID | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `WATCH_LIST_ID` — VARCHAR(100), NOT NULL
- `STATION_ID` — VARCHAR(70)

### STOCKDB.FDB — 7 tables with 0 rows

### STOCKDB.CUSTOMERS — 0 rows · 139 columns

- Constraints: PK: none declared | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `ACCOUNT_REF` — VARCHAR(10), NOT NULL
- `A_NAME` — VARCHAR(60)
- `ADDRESS_1` — VARCHAR(60)
- `ADDRESS_2` — VARCHAR(60)
- `ADDRESS_3` — VARCHAR(60)
- `ADDRESS_4` — VARCHAR(60)
- `ADDRESS_5` — VARCHAR(60)
- `C_ADDRESS_1` — VARCHAR(60)
- `C_ADDRESS_2` — VARCHAR(60)
- `C_ADDRESS_3` — VARCHAR(60)
- `C_ADDRESS_4` — VARCHAR(60)
- `C_ADDRESS_5` — VARCHAR(60)
- `CONTACT_NAME` — VARCHAR(30)
- `TELEPHONE` — VARCHAR(30)
- `TELEPHONE_2` — VARCHAR(30)
- `FAX` — VARCHAR(30)
- `E_MAIL` — VARCHAR(255)
- `WEB_ADDRESS` — VARCHAR(255)
- `TRADE_CONTACT` — VARCHAR(30)
- `DEL_NAME` — VARCHAR(60)
- `DEL_ADDRESS_1` — VARCHAR(60)
- `DEL_ADDRESS_2` — VARCHAR(60)
- `DEL_ADDRESS_3` — VARCHAR(60)
- `DEL_ADDRESS_4` — VARCHAR(60)
- `DEL_ADDRESS_5` — VARCHAR(60)
- `DEL_CONTACT_NAME` — VARCHAR(30)
- `DEL_TELEPHONE` — VARCHAR(30)
- `DEL_FAX` — VARCHAR(30)
- `ANALYSIS_1` — VARCHAR(30)
- `ANALYSIS_2` — VARCHAR(30)
- `ANALYSIS_3` — VARCHAR(30)
- `DEPT_NUMBER` — DECIMAL
- `DEPT_NAME` — VARCHAR(60)
- `STATUS_NUMBER` — DECIMAL
- `STATUS_TEXT` — VARCHAR(60)
- `DEF_TAX_CODE` — VARCHAR(3)
- `DEF_NOM_CODE` — VARCHAR(8)
- `VAT_REG_NUMBER` — VARCHAR(30)
- `CURRENCY` — DECIMAL
- `COUNTRY_CODE` — VARCHAR(2)
- `DISCOUNT_TYPE` — DECIMAL
- `DISCOUNT_RATE` — DOUBLE
- `PRICING_REF` — VARCHAR(8)
- `SETTLEMENT_DISC_RATE` — DOUBLE
- `SETTLEMENT_DUE_DAYS` — DECIMAL
- `PAYMENT_DUE_DAYS` — DECIMAL
- `CREDIT_LIMIT` — DOUBLE
- `ACCOUNT_ON_HOLD` — DECIMAL
- `TERMS` — VARCHAR(30)
- `RESTRICT_MAIL` — DECIMAL
- `TERMS_AGREED` — DECIMAL
- `DATE_ACCOUNT_OPENED` — TIMESTAMP
- `DATE_NEXT_CREDIT` — TIMESTAMP
- `DATE_LAST_CREDIT` — TIMESTAMP
- `CREDIT_POSITION` — VARCHAR(19)
- `CREDIT_POS_CODE` — DECIMAL
- `CAN_CHARGE` — DECIMAL
- `USE_BACS` — DECIMAL
- `BACS_REF` — VARCHAR(60)
- `BUREAU_CODE` — DECIMAL
- `CREDIT_REF` — VARCHAR(60)
- `DATE_CREDIT_APPLIED` — TIMESTAMP
- `DATE_CREDIT_RECEIVED` — TIMESTAMP
- `OVERRIDE_TAX_CODE` — DECIMAL
- `LAST_PAYMENT_DATE` — TIMESTAMP
- `FIRST_INV_DATE` — TIMESTAMP
- `AVERAGE_PAY_DAYS` — DOUBLE
- `LAST_INV_DATE` — TIMESTAMP
- `BALANCE` — DOUBLE
- `TURNOVER_MTD` — DOUBLE
- `TURNOVER_YTD` — DOUBLE
- `PRIOR_YEAR` — DOUBLE
- `BANK_NAME` — VARCHAR(60)
- `BANK_ADDRESS_1` — VARCHAR(60)
- `BANK_ADDRESS_2` — VARCHAR(60)
- `BANK_ADDRESS_3` — VARCHAR(60)
- `BANK_ADDRESS_4` — VARCHAR(60)
- `BANK_ADDRESS_5` — VARCHAR(60)
- `BANK_SORT_CODE` — VARCHAR(10)
- `BANK_ACCOUNT_NAME` — VARCHAR(60)
- `BANK_ACCOUNT_NUMBER` — VARCHAR(60)
- `BANK_IBAN` — VARCHAR(60)
- `BANK_BIC` — VARCHAR(60)
- `BANK_ROLLNUMBER` — VARCHAR(60)
- `BANK_ADDITIONALREF1` — VARCHAR(60)
- `BANK_ADDITIONALREF2` — VARCHAR(60)
- `BANK_ADDITIONALREF3` — VARCHAR(60)
- `DEFAULT_FUND_ID` — INTEGER
- `GIFT_AID` — DECIMAL
- `INVOICE_BF` — DOUBLE
- `INVOICE_MTH1` — DOUBLE
- `INVOICE_MTH2` — DOUBLE
- `INVOICE_MTH3` — DOUBLE
- `INVOICE_MTH4` — DOUBLE
- `INVOICE_MTH5` — DOUBLE
- `INVOICE_MTH6` — DOUBLE
- `INVOICE_MTH7` — DOUBLE
- `INVOICE_MTH8` — DOUBLE
- `INVOICE_MTH9` — DOUBLE
- `INVOICE_MTH10` — DOUBLE
- `INVOICE_MTH11` — DOUBLE
- `INVOICE_MTH12` — DOUBLE
- `INVOICE_CF` — DOUBLE
- `CREDIT_BF` — DOUBLE
- `CREDIT_MTH1` — DOUBLE
- `CREDIT_MTH2` — DOUBLE
- `CREDIT_MTH3` — DOUBLE
- `CREDIT_MTH4` — DOUBLE
- `CREDIT_MTH5` — DOUBLE
- `CREDIT_MTH6` — DOUBLE
- `CREDIT_MTH7` — DOUBLE
- `CREDIT_MTH8` — DOUBLE
- `CREDIT_MTH9` — DOUBLE
- `CREDIT_MTH10` — DOUBLE
- `CREDIT_MTH11` — DOUBLE
- `CREDIT_MTH12` — DOUBLE
- `CREDIT_CF` — DOUBLE
- `PAYMENT_BF` — DOUBLE
- `PAYMENT_MTH1` — DOUBLE
- `PAYMENT_MTH2` — DOUBLE
- `PAYMENT_MTH3` — DOUBLE
- `PAYMENT_MTH4` — DOUBLE
- `PAYMENT_MTH5` — DOUBLE
- `PAYMENT_MTH6` — DOUBLE
- `PAYMENT_MTH7` — DOUBLE
- `PAYMENT_MTH8` — DOUBLE
- `PAYMENT_MTH9` — DOUBLE
- `PAYMENT_MTH10` — DOUBLE
- `PAYMENT_MTH11` — DOUBLE
- `PAYMENT_MTH12` — DOUBLE
- `PAYMENT_CF` — DOUBLE
- `DISCOUNTRATING` — VARCHAR(50)
- `CASHCUSTOMER` — DECIMAL
- `CANBOOKOUT` — DECIMAL
- `SHOWPRICES` — VARCHAR(4)
- `VATCODE` — VARCHAR(3)
- `NEEDORDERREF` — DECIMAL
- `ORDERREFPROMPT` — VARCHAR(100)
- `EMAIL` — VARCHAR(250)

### STOCKDB.DISCOUNT_MAPPINGS — 0 rows · 3 columns

- Constraints: PK: DISCCAT, LISTHEADING, CUSTCODE | FK: (DISCCAT) → DISCOUNTRATINGS.(DISCCAT) | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `DISCCAT` — VARCHAR(50), NOT NULL
- `LISTHEADING` — VARCHAR(50), NOT NULL
- `CUSTCODE` — VARCHAR(10), NOT NULL

### STOCKDB.GLASSOPCATAGORIES — 0 rows · 7 columns

- Constraints: PK: GLASSOPCAT | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `GLASSOPCAT` — VARCHAR(20), NOT NULL
- `APPLYLIMITS` — DECIMAL
- `CATDISCSET` — DECIMAL
- `GLASSCAT` — VARCHAR(70), NOT NULL
- `LASTMODIFIED` — TIMESTAMP
- `MINIMUMSIZE` — FLOAT
- `MEASUREDIN` — VARCHAR(20)

### STOCKDB.GLASSOPS — 0 rows · 20 columns

- Constraints: PK: GLASSOP | FK: (GLASSOPCAT) → GLASSOPCATAGORIES.(GLASSOPCAT) | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `GLASSOP` — VARCHAR(8), NOT NULL
- `GLASSOPCAT` — VARCHAR(20)
- `DESCRIPTION` — VARCHAR(150)
- `PRICE` — DOUBLE
- `APPLYLIMITS` — DECIMAL
- `MEASUREDIN` — VARCHAR(4)
- `ITEMDISCSET` — INTEGER
- `CATDISCSET` — INTEGER
- `MINIMUMSIZE` — DOUBLE
- `LASTMODIFIED` — TIMESTAMP
- `MODIFIEDBY` — VARCHAR(4)
- `CUSTDISCSET` — INTEGER
- `MINIMUM_SALE_PRICE` — DOUBLE
- `SPECIAL_DISC_SET` — INTEGER
- `TAX_CODE` — VARCHAR(3)
- `PERCENTAGE_ADJUST` — FLOAT
- `SO` — FLOAT
- `PROMPT_FOR_DRAWING` — INTEGER
- `PROMPT_PLACEMENT` — INTEGER
- `AUTOADD` — INTEGER

### STOCKDB.PROCITEMDISCOUNTS — 0 rows · 6 columns

- Constraints: PK: PRODCODE, DISCCAT | FK: (DISCCAT) → DISCOUNTRATINGS.(DISCCAT) | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `PRODCODE` — VARCHAR(8), NOT NULL
- `DISCCAT` — VARCHAR(50), NOT NULL
- `DISCOUNT` — DOUBLE
- `LASTMODIFIED` — TIMESTAMP
- `MODIFIEDBY` — VARCHAR(4)
- `TARGETPRICE` — FLOAT

### STOCKDB.SPECIAL_RATES — 0 rows · 5 columns

- Constraints: PK: PRODCODE, LOWR, HIGHR | FK: (PRODCODE) → PRICELISTDETAILS.(PRODCODE) | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `PRODCODE` — VARCHAR(30), NOT NULL
- `LOWR` — FLOAT, NOT NULL
- `HIGHR` — FLOAT, NOT NULL
- `EXVAT` — DOUBLE
- `INHERIT_DISCOUNT` — VARCHAR(3)

### STOCKDB.SUBCATFILTERS — 0 rows · 2 columns

- Constraints: PK: SUBCATAGORYID, FILTERNAME | FK: (SUBCATAGORYID) → PRICELISTSUBCATAGORIES.(SUBCATAGORYID) | rows=0
- Columns (`NOT NULL` schema flags shown; all columns are empty because the table has no rows):

- `SUBCATAGORYID` — INTEGER, NOT NULL
- `FILTERNAME` — VARCHAR(70), NOT NULL

## 6. Triggers and procedures

### TADATA.FDB triggers (5)

- `POST_NEW_FAX` on `FAXLIST` (trigger type code 1)
- `TA_DELETED_TRANS` on `INVOICE` (trigger type code 6)
- `TA_NEW_FAX` on `FAXLIST` (trigger type code 1)
- `TA_NEW_TRANS` on `INVOICE` (trigger type code 1)
- `TA_UPDATED_TRANS` on `INVOICE` (trigger type code 4)

### TADATA.FDB procedures (16)

`ALERT_FAX_CHANGED`, `GET_ATTATMENT_ID`, `GET_JS_ID`, `GET_LINE_ID`, `GET_NEW_MOD_ID`, `GET_NEW_PID`, `GET_NEW_STATUS_ID`, `GET_PRICELIST_DETAILS_ID`, `GET_PRICELIST_ID`, `GET_PROC_LINE_ID`, `GET_SUB_CAT_ID`, `GET_TRANS_ID`, `GET_TRANS_TOTAL`, `RECORD_CHANGED`, `SEND_NEW_EVENT`, `TRANS_CREATED`

### STOCKDB.FDB triggers (1)

- `T$_PRICELISTID` on `PRICELIST` (trigger type code 1)

### STOCKDB.FDB procedures (12)

`CHECK_PRODCODE_EXISTS`, `GETLAST_CODE`, `GETPRICELIST_LISTALPHA`, `GET_PROCESS_DEFAULTS`, `GET_FIRST_CAT`, `GET_HEADING_FOR_CODE`, `GET_LINE_ID`, `GET_LISTALPHA`, `GET_PRICELIST_DETAILS_ID`, `GET_PRICELIST_ID`, `GET_PRODUCT_DEFAULTS`, `GET_SUB_CAT_ID`

## 7. Inspection limits

- Trigger bodies/procedure sources and view definitions are not included; trigger/procedure names, target tables and type codes are listed. Views report compiled BLR only.
- `EMPTY` flags and null percentages come from aggregate scans of the current local copies; `distinct` counts are aggregate cardinalities and do not identify records.
- Table-level row counts include all rows present (including cancelled/archived/historical rows); reporting filters are not applied here.
