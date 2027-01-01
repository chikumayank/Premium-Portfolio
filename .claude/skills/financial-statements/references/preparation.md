# Preparing the statements

## 1. Before you start: get these
Trial balance (closing, before profit transfer) · last signed statements · bank reconciliations and confirmations · fixed asset register · inventory count and valuation ·
receivable and payable ageing · loan agreements, sanction letters, covenant certificates · lease list · tax computations and returns · payroll and actuarial reports ·
related party list · board/partner minutes · litigation list · events since year-end. Missing ones go on the open items list.

## 2. Workflow
1. **Tie the opening.** This year's opening balances = last signed closing, account by account. Explain every difference.
2. **Clean the trial balance.** Clear suspense, negative cash, debtors with credit balances (show as liabilities), creditors with debit balances (show as advances), inter-branch and inter-company differences.
3. **Map** each account to a statement line. New accounts need a documented mapping. Split accounts that mix current and non-current.
4. **Post closing entries** in this order: cut-off → accruals and prepayments → depreciation and amortisation → inventory → expected losses / bad debts → employee benefits → leases → borrowings (effective interest, current maturities, unpaid interest) → foreign exchange → provisions → current tax → deferred tax. Tax is last because everything else moves it.
5. **Group only:** align policies and dates → translate → eliminate balances, sales, unrealised profit, dividends, investment against equity → non-controlling interest → goodwill.
6. **Build** the balance sheet, income statement, changes in equity, cash flow, notes.
7. **Self-check** with `fs_tool.py check`, then hand to QC. The preparer never clears their own QC.

Keep an entry log: number, debit, credit, amount, reason, evidence, who approved.

## 3. Cash flow without tears
Indirect method, from profit before tax:
- Add back non-cash: depreciation, impairment, unrealised exchange, provisions, share-based pay, gain or loss on disposal.
- Take finance cost and investment income out of operating and show them where the framework puts them.
- Working capital movement excludes: capital creditors, accrued interest, tax balances, acquired subsidiaries, exchange translation.
- Show **gross** purchases and sale proceeds of assets, and gross borrowings and repayments (netting only where the standard allows).
- Non-cash deals (new leases, conversion of debt, share swaps) are disclosed, never shown as flows.
- Closing cash must equal the balance sheet cash note. Overdrafts, restricted cash and deposits over three months are the usual breakers.

**If it does not tally, test in this order:** opening cash → profit figure used → tax paid vs tax charge → capital creditors → interest accrued → asset disposals → reserves movements not through profit → exchange → the difference halved (wrong sign) → divisible by 9 (transposed digits).

## 4. Areas where drafts most often go wrong
| Area | Do this |
|---|---|
| Current vs non-current | Next 12 months' loan repayments are current. A covenant breach at year-end usually makes the loan current unless the framework's waiver test is met |
| Revenue | Apply the contract model: who is principal, what is promised, when control passes, variable price. Gross vs net changes revenue without changing profit, so it is easy to miss |
| Inventory | Lower of cost and net realisable value; test sales after year-end; normal capacity for overheads |
| Receivables | Ageing ties to ledger; subsequent receipts; expected-loss model or incurred-loss per framework |
| Fixed assets | Register ties to ledger; capital work complete but not capitalised; componentisation; borrowing cost |
| Leases | Completeness: compare rent expense with the lease list |
| Employee benefits | Actuarial report date, discount rate, data given to actuary; effect of new labour law |
| Provisions | Present obligation, probable, reliable. Otherwise disclose. Legal letters, not management's hope |
| Deferred tax | Prove the rate: accounting profit to tax charge. Losses recognised need evidence of future profit |
| Equity | Shares agree to the register and filings; application money; conversion terms (debt or equity) |
| Related parties | Start from the register and directors' interests, then search the ledger for the names |
| Subsequent events | Read minutes, bank statements and ledgers up to the signing date |

## 5. Notes
Order: entity and basis → framework statement → policies that matter (not copied boilerplate) → judgements and estimates → line-by-line notes in statement order → risks → related parties → contingencies and commitments → segments/EPS if needed → subsequent events.
Every note total agrees to the face. Every line on the face with a note number has that note. Policies with no balance behind them come out.

## 6. Comparatives
Same basis as this year. Reclassification: disclose nature, amount, reason. Error: restate if material and disclose. Change in estimate: prospective. Do not call an error a "regrouping".
