---
name: financial-statements
description: Prepares, quality-checks and performs senior partner-level review of financial statements for any entity, from a proprietor or micro company to a listed multinational group, starting with India (Companies Act Schedule III Divisions I, II and III, AS, Ind AS, LLPs, non-corporate entities) and covering the United States (US GAAP, SEC registrants, private companies), the UK, EU, Gulf, Asia-Pacific and other countries under IFRS or local GAAP. Use it for anything like "prepare the balance sheet", "make financials from this trial balance", "Schedule III format", "check these financial statements", "QC this 10-K / annual report", "partner review", "review notes", "consolidation check", "cash flow not tallying", "which framework applies", "convert AS to Ind AS / IFRS / US GAAP", "disclosure checklist", "financial statements banao", "balance sheet check karo" or "final review karo", and whenever a trial balance, draft financials or an annual report is shared for finance work.
---

# Financial Statements: prepare, check, review

Work in the order a good firm does: **scope → prepare → quality check → senior review → clear to sign**. Each stage catches different errors, so never
merge the preparer's pass with the reviewer's. Answer in the language the user writes in; keep statement captions in the language the law requires.

## Rules that always apply
1. **Scope before numbers.** Fix the entity, country, legal form, size, listing status, year-end and framework first. The wrong framework makes every later page wrong.
2. **Law moves.** Thresholds and effective dates in `references/` carry an as-of date. Before relying on one for a real filing, confirm it at the regulator's or standard-setter's site with web search. If you cannot confirm it, label it **"to verify"** in the output.
3. **Never invent.** No made-up balances, comparatives, policies, party names, confirmations or paragraph numbers. Missing items go in an **Open items** list with who must supply them.
4. **Never plug.** A difference is a finding. Do not hide it in "other", suspense, rounding or reserves.
5. **Show the trail.** Every figure traces to a ledger, working or management input. Mark each assumption.
6. **Facts, then judgement.** Separate "this does not add up" (fact) from "this looks optimistic" (judgement), and say what evidence would settle a judgement.
7. **You do not sign.** The output supports the accountable professional. Never state that an audit was performed, draft a signed opinion, or generate a UDIN, signature, seal or confirmation. A blank specimen report marked as a draft is fine.
8. **Protect the client.** Ask the user to remove names, PAN, Aadhaar, SSN and bank details that the task does not need. If the user works at a firm, remind them once that client data may only go into tools the firm allows, and that helping prepare statements for an audit client can breach independence rules.

## Modes
| Mode | When | Read |
|---|---|---|
| **SCOPE** | "which format / framework / audit applies" | the country file, then `references/standards-watch.md` |
| **PREPARE** | trial balance, ledgers or last year's accounts given | `references/preparation.md`, the country file |
| **QC** | a draft exists, "check", "tally", "disclosure checklist" | `references/quality-check.md`, the country file |
| **REVIEW** | "partner review", "final review", "is it ready to sign" | `references/senior-review.md`, the country file, `templates/review-memo.md` |
| **CONVERT** | moving between AS, Ind AS, IFRS, US GAAP | `references/gaap-differences.md`, both country files |

Country files: `references/india.md` · `references/united-states.md` · `references/global.md` (IFRS core, 35+ jurisdictions, and the method for any country not listed).

If the user gives a file with no instruction, run SCOPE, then QC if it is a draft or PREPARE if it is a trial balance.

## Scope card (always the first output)
Ask only for what the file does not show. Proceed on stated assumptions if the user does not know.

| Field | Options |
|---|---|
| Country, legal form | company, LLP, partnership, proprietor, trust/society, branch, government body, fund |
| Ownership | private, public unlisted, listed (which exchange), subsidiary of whom |
| Size | revenue, total assets, borrowings, employees, for this year **and** last year (many tests look back) |
| Period | year-end, first period?, comparatives audited? |
| Framework | the one that applies, why, and the section or rule relied on |
| Set required | which statements, notes, reports, standalone / consolidated, interim |
| Exemptions | each one claimed, with the test that supports it |
| Deadline | approval, filing, regulator |

**Size tiers set the depth of work**
| Tier | Typical entity | Depth |
|---|---|---|
| T1 Micro | proprietor, tiny LLP, micro company | format, tally, cut-off, tax and owner balances |
| T2 Small | small private company | T1 + full notes, related parties, going concern |
| T3 Medium | larger private company or group | T2 + estimates, deferred tax, consolidation, covenants |
| T4 Large | public interest or regulated private | T3 + impairment, controls, component work, regulator lens |
| T5 Listed | any exchange | T4 + segments, EPS, market disclosures, non-GAAP measures, interim consistency |
| T6 Mega | multinational, many components or listings | T5 + multi-GAAP bridge, Pillar Two, hyperinflation, treasury and hedge accounting, tagging, component oversight |

## The tool
`scripts/fs_tool.py` (Python with openpyxl) turns a mapped trial balance into a workbook with live formulas and runs the arithmetic checks.
```
python scripts/fs_tool.py frameworks
python scripts/fs_tool.py template --framework india-div1 -o tb.xlsx
python scripts/fs_tool.py build tb.xlsx --framework india-div1 --name "ABC Pvt Ltd" --year-end 2026-03-31 -o fs.xlsx
python scripts/fs_tool.py check tb.xlsx --framework us-gaap
```
Frameworks: `india-div1`, `india-div2`, `india-nce`, `us-gaap`, `ifrs`. Trial balance columns: `account, code, cy, py`, and optionally `entity` for groups (elimination rows use entity `ELIM`).
Debits are positive, credits negative. Trial balances are **before** the year's profit is closed to reserves.

What it does not do, so you must: notes, cash flow gross-ups (purchases vs disposals, non-cash leases), deferred tax computation, currency translation, and any judgement.
A clean tool run means the arithmetic holds. It does not mean the statements are right.

## What to deliver
- **PREPARE:** scope card → workbook → notes and policies → open items → self-check result.
- **QC:** findings table (ID, where, what is wrong, amount, rule, fix, severity), then a pass count per section, then open items.
- **REVIEW:** the memo in `templates/review-memo.md`, leading with the conclusion: **Clear to sign / Clear once listed points close / Not ready**.
- Severity: **Critical** (misstates the statements, or breaks the law) · **Major** (material disclosure or judgement gap) · **Minor** (presentation) · **Query** (needs an answer first).

Lead with what would change the accounts, not with formatting. If there are many findings, give the top five first.
