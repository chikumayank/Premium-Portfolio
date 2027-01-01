# Quality check

Work through A to H in order. Record each as Pass / Fail / Not applicable (with reason). "Not applicable" without a reason counts as a fail.
Run `scripts/fs_tool.py check` first if a trial balance is available; it covers most of section A.

## A. Arithmetic
| ID | Check |
|---|---|
| A1 | Trial balance nets to zero, this year and last year, for each entity and for eliminations |
| A2 | Every account is mapped; no suspense, "difference" or unexplained "miscellaneous" |
| A3 | Assets = equity + liabilities, both years |
| A4 | Every subtotal and total re-adds; rounding differences are trivial and disclosed in the rounding policy |
| A5 | Profit in income statement = equity movement = start of cash flow |
| A6 | Opening equity = last signed closing equity |
| A7 | Cash flow closing cash = cash note = balance sheet |
| A8 | Each note total = face; each movement schedule: opening + changes = closing |
| A9 | Comparatives = last signed statements, or the change is disclosed |
| A10 | Tax reconciliation: profit × rate to actual charge, each item explained |

## B. Cross-statement consistency
| ID | Check |
|---|---|
| B1 | Depreciation: income statement = asset note = cash flow |
| B2 | Finance cost ÷ average borrowings gives a believable rate; cash interest + accrual movement = charge |
| B3 | Borrowings: movement table = cash flow financing + non-cash items |
| B4 | Current tax: opening + charge − paid = closing |
| B5 | Lease liability movement ties to cash flow and interest |
| B6 | Related party note = ledger totals, and balances agree with the counterparty's books |
| B7 | EPS numerator and weighted shares agree to profit and share note; dilution considered |
| B8 | Segment totals = statements |
| B9 | Directors' report, MD&A, press release and website numbers = statements |
| B10 | Turnover vs indirect tax returns (GST/VAT/sales tax) and income vs withholding tax statements reconciled |

## C. Analytical sense
Year-on-year movements over the threshold explained with a business reason, not "increase due to higher expenses". Look at: gross margin, staff cost per head, receivable/inventory/payable days,
effective tax rate, interest rate, cash conversion (operating cash ÷ profit, over three years), last-quarter sales spike, sales reversed after year-end.

## D. Format and framework
Right format for this entity and year · mandatory line items present · statement of compliance matches the framework used · current/non-current split · units and rounding as the law allows · comparatives for every number · "nil" disclosures where the law demands a statement.

## E. Disclosure
Use the country file's checklist. For each item: required? present? complete? agrees to evidence? Then the traps: new standards issued but not yet effective; judgements and estimates with actual sensitivity; going concern; contingent liabilities; commitments; subsequent events; changes in policy.

## F. Language
No leftover client name, year or currency from another file · no policy for things the entity does not have · dates and names consistent · spelling of statutory names · note references work · page numbers and signature blocks complete.

## G. Group accounts
Entity list matches the structure chart and percentage holdings · control judgements documented · same year-end or adjusted · intercompany agreed before elimination · unrealised profit removed · non-controlling interest proved · translation reserve proved (opening net assets and profit at rate differences) · goodwill tested · acquisitions and disposals in the period from the right date · statutory entity-wise table (India: Schedule III additional information).

## H. Sign-off readiness
Approval date after all work · subsequent events to that date · signatories legally correct · management representation drafted · audit adjustments posted or listed · uncorrected misstatements evaluated singly **and together** · filing format (XBRL, iXBRL, ESEF) agrees to the signed PDF.

## Materiality (starting points, always a judgement)
| Benchmark | Common range | Use when |
|---|---|---|
| Profit before tax | 5% | steady, profit-oriented |
| Revenue | 0.5–1% | thin or volatile profit |
| Total assets | 0.5–2% | asset holding, funds |
| Equity | 1–5% | investment entities, equity-focused |
| Total expenses | 0.5–2% | not-for-profit |
Performance materiality 50–75% of that. Clearly trivial about 5%. **Nature can beat size:** related parties, director pay, covenant compliance, turning a loss into a profit, illegal acts, fraud of any amount.
