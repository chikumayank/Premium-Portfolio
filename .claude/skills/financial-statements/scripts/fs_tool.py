#!/usr/bin/env python3
"""Trial balance to financial statements, with arithmetic checks.

Input: .xlsx (sheet "TB" or the first sheet) or .csv with columns
account, code, cy, py and optionally entity. Debits positive, credits negative,
before the year's profit is closed to reserves. Group eliminations use entity ELIM.
"""
import argparse, csv, re, sys
from collections import defaultdict
from decimal import Decimal, InvalidOperation

# code: (section, default caption, cash flow class)
# Sections: NCA CA EQ NCL CL | INC EXP TAX OCI.  Cash flow: INV FIN WC CASH RES TAX NC
CODES = {
    "PPE": ("NCA", "Property, plant and equipment", "INV"),
    "CWIP": ("NCA", "Capital work in progress", "INV"),
    "ROU": ("NCA", "Right-of-use assets", "INV"),
    "INVPROP": ("NCA", "Investment property", "INV"),
    "GW": ("NCA", "Goodwill", "INV"),
    "INTAN": ("NCA", "Other intangible assets", "INV"),
    "INV_NC": ("NCA", "Non-current investments", "INV"),
    "LOAN_NC": ("NCA", "Non-current loans", "INV"),
    "DTA": ("NCA", "Deferred tax assets", "TAX"),
    "ONCA": ("NCA", "Other non-current assets", "WC"),
    "INVY": ("CA", "Inventories", "WC"),
    "INV_C": ("CA", "Current investments", "INV"),
    "TR": ("CA", "Trade receivables", "WC"),
    "CASH": ("CA", "Cash and cash equivalents", "CASH"),
    "BANK": ("CA", "Other bank balances", "INV"),
    "LOAN_C": ("CA", "Current loans", "INV"),
    "CTA": ("CA", "Current tax assets", "TAX"),
    "OCA": ("CA", "Other current assets", "WC"),
    "SC": ("EQ", "Share capital", "FIN"),
    "SP": ("EQ", "Securities premium", "FIN"),
    "RE": ("EQ", "Retained earnings", "RES"),
    "OCIR": ("EQ", "Accumulated other comprehensive income", "RES"),
    "ORES": ("EQ", "Other reserves", "RES"),
    "NCI": ("EQ", "Non-controlling interests", "RES"),
    "BOR_NC": ("NCL", "Non-current borrowings", "FIN"),
    "LL_NC": ("NCL", "Non-current lease liabilities", "FIN"),
    "PROV_NC": ("NCL", "Non-current provisions", "WC"),
    "DTL": ("NCL", "Deferred tax liabilities", "TAX"),
    "ONCL": ("NCL", "Other non-current liabilities", "WC"),
    "BOR_C": ("CL", "Current borrowings", "FIN"),
    "LL_C": ("CL", "Current lease liabilities", "FIN"),
    "TP_MSME": ("CL", "Trade payables: micro and small enterprises", "WC"),
    "TP": ("CL", "Trade payables", "WC"),
    "OCL": ("CL", "Other current liabilities", "WC"),
    "PROV_C": ("CL", "Current provisions", "WC"),
    "CTL": ("CL", "Current tax liabilities", "TAX"),
    "REV": ("INC", "Revenue", ""),
    "OINC": ("INC", "Other income", ""),
    "IINC": ("INC", "Interest and investment income", ""),
    "COGS": ("EXP", "Cost of sales", ""),
    "MAT": ("EXP", "Cost of materials consumed", ""),
    "PUR": ("EXP", "Purchases of stock-in-trade", ""),
    "CHGI": ("EXP", "Changes in inventories", ""),
    "EMP": ("EXP", "Employee benefits expense", ""),
    "SGA": ("EXP", "Selling, general and administrative", ""),
    "RND": ("EXP", "Research and development", ""),
    "DEP": ("EXP", "Depreciation and amortisation", ""),
    "IMP": ("EXP", "Impairment losses", ""),
    "OEXP": ("EXP", "Other expenses", ""),
    "FIN": ("EXP", "Finance costs", ""),
    "EXC": ("EXP", "Exceptional items", ""),
    "TAXC": ("TAX", "Current tax", ""),
    "TAXD": ("TAX", "Deferred tax", ""),
    "OCI_N": ("OCI", "Items that will not be reclassified to profit or loss", ""),
    "OCI_R": ("OCI", "Items that may be reclassified to profit or loss", ""),
}
INDIA = {"REV": "Revenue from operations", "TP": "Trade payables: other than micro and small enterprises",
         "ONCL": "Other long-term liabilities"}
DIV1 = {**INDIA, "INV_NC": "Non-current investments", "RE": "Surplus in statement of profit and loss",
        "INTAN": "Intangible assets", "LOAN_NC": "Long-term loans and advances",
        "BOR_NC": "Long-term borrowings", "BOR_C": "Short-term borrowings",
        "PROV_NC": "Long-term provisions", "PROV_C": "Short-term provisions",
        "LOAN_C": "Short-term loans and advances", "DTA": "Deferred tax assets (net)",
        "DTL": "Deferred tax liabilities (net)", "NCI": "Minority interest"}
AS_BAN = {"ROU": "AS 19 keeps operating leases off the balance sheet",
          "LL_NC": "AS 19 keeps operating leases off the balance sheet",
          "LL_C": "AS 19 keeps operating leases off the balance sheet",
          "OCI_N": "accounting standards have no other comprehensive income",
          "OCI_R": "accounting standards have no other comprehensive income",
          "OCIR": "accounting standards have no other comprehensive income"}
FRAMEWORKS = {
    "india-div1": dict(title="Schedule III Division I (Accounting Standards)", order="liab", labels=DIV1, ban=AS_BAN,
                       merge={}, bs="Balance Sheet", pl="Statement of Profit and Loss"),
    "india-div2": dict(title="Schedule III Division II (Ind AS)", order="asset", labels={**INDIA, "ORES": "Other equity: other reserves", "RE": "Other equity: retained earnings", "SC": "Equity share capital", "SP": "Other equity: securities premium"},
                       ban={}, merge={}, bs="Balance Sheet", pl="Statement of Profit and Loss"),
    "india-nce": dict(title="ICAI format for non-corporate entities and LLPs", order="liab",
                      labels={**DIV1, "SC": "Owners' capital account", "RE": "Owners' current account and surplus"},
                      ban={**AS_BAN, "SP": "non-corporate entities and LLPs have no securities premium"}, merge={},
                      bs="Balance Sheet", pl="Statement of Profit and Loss"),
    "us-gaap": dict(title="US GAAP, classified", order="us",
                    labels={"TR": "Accounts receivable, net", "TP": "Accounts payable", "INVY": "Inventories", "REV": "Net sales",
                            "COGS": "Cost of sales", "SC": "Common stock", "SP": "Additional paid-in capital",
                            "BOR_NC": "Long-term debt", "BOR_C": "Current portion of long-term debt and short-term borrowings",
                            "FIN": "Interest expense", "DEP": "Depreciation and amortization",
                            "ROU": "Operating and finance lease right-of-use assets", "NCI": "Noncontrolling interests",
                            "TAXC": "Current income tax expense", "TAXD": "Deferred income tax expense"},
                    ban={"EXC": "US GAAP has no exceptional or extraordinary line; use the nature of the item",
                         "INVPROP": "US GAAP has no investment property category; use PPE"},
                    merge={"TP_MSME": "TP"}, bs="Consolidated Balance Sheet", pl="Statement of Operations"),
    "ifrs": dict(title="IFRS, by nature or function", order="asset", labels={}, ban={}, merge={"TP_MSME": "TP"},
                 bs="Statement of Financial Position", pl="Statement of Profit or Loss and Other Comprehensive Income"),
}
SECTION = {"NCA": "Non-current assets", "CA": "Current assets", "EQ": "Equity", "NCL": "Non-current liabilities",
           "CL": "Current liabilities", "INC": "Income", "EXP": "Expenses", "TAX": "Tax expense", "OCI": "Other comprehensive income"}
DEBIT = {"NCA", "CA", "EXP", "TAX"}
CONTRA = re.compile(r"accum|allowance|provision for (doubtful|bad|expected)|impairment|drawings|treasury|discount|return|contra|deficit|loss|closing (stock|inventor)|credit entitlement|reversal|benefit", re.I)
VAGUE = re.compile(r"suspense|difference|unidentified|unreconciled|clearing|to be (checked|confirmed)|\btbc\b", re.I)
D0 = Decimal(0)


class InputError(Exception):
    pass


def num(v, where):
    if v is None or str(v).strip() in ("", "-"):
        return D0
    s = str(v).strip().replace(",", "").replace("\u2212", "-")
    sign = 1
    m = re.fullmatch(r"\((.*)\)", s)
    if m:
        s, sign = m.group(1), -1
    m = re.fullmatch(r"(.*?)\s*(dr|cr)\.?", s, re.I)
    if m:
        s, sign = m.group(1), sign * (-1 if m.group(2).lower() == "cr" else 1)
    try:
        d = Decimal(s)
        if not d.is_finite():
            raise InvalidOperation
        return sign * d
    except InvalidOperation:
        raise InputError(f"{where}: '{v}' is not a number")


def read_tb(path):
    if path.lower().endswith(".csv"):
        with open(path, newline="", encoding="utf-8-sig") as f:
            rows = list(csv.reader(f))
    else:
        from openpyxl import load_workbook
        wb = load_workbook(path, data_only=True, read_only=True)
        ws = wb["TB"] if "TB" in wb.sheetnames else wb.worksheets[0]
        rows = [list(r) for r in ws.iter_rows(values_only=True)]
    head = [str(h or "").strip().lower() for h in (rows[0] if rows else [])]
    missing = [c for c in ("account", "code", "cy", "py") if c not in head]
    if missing:
        raise InputError("Missing column(s): " + ", ".join(missing) + ". Run 'template' to get the layout.")
    ix, out = {c: head.index(c) for c in head if c}, []
    for n, r in enumerate(rows[1:], 2):
        get = lambda c: r[ix[c]] if c in ix and ix[c] < len(r) else None
        acc, code = str(get("account") or "").strip(), str(get("code") or "").strip().upper()
        cy, py = num(get("cy"), f"Row {n}, cy"), num(get("py"), f"Row {n}, py")
        if not acc and not code and not cy and not py:
            continue
        out.append(dict(row=n, account=acc, code=code, cy=cy, py=py, entity=str(get("entity") or "").strip()))
    if not out:
        raise InputError("The trial balance has no rows.")
    return out


def analyse(tb, fw, materiality=None, tol=Decimal(1)):
    """Return (totals by code with natural sign, derived figures, findings)."""
    F, out = FRAMEWORKS[fw], []
    add = lambda sev, cid, msg: out.append((sev, cid, msg))
    fmt = lambda x: f"{x:,.2f}".rstrip("0").rstrip(".")
    for y in ("cy", "py"):
        by = defaultdict(lambda: D0)
        for r in tb:
            by[r["entity"]] += r[y]
        for e, s in by.items():
            if abs(s) > tol:
                add("FAIL", "A1", f"Trial balance {y.upper()}{' for ' + e if e else ''} is out by {fmt(s)} ({'debits' if s > 0 else 'credits'} are higher)")
    T = defaultdict(lambda: [D0, D0])
    seen, groups = defaultdict(list), {r["entity"] for r in tb if r["entity"]}
    for r in tb:
        code = F["merge"].get(r["code"], r["code"])
        seen[(r["entity"], r["account"].lower())].append(r["row"])
        if VAGUE.search(r["account"]) and (r["cy"] or r["py"]):
            add("FAIL", "A2", f"Row {r['row']} '{r['account']}' must be cleared: {fmt(r['cy'])}")
        if code not in CODES:
            add("FAIL", "A2", f"Row {r['row']} '{r['account']}' has {'no code' if not code else 'unknown code ' + code}; it is left out of the statements")
            continue
        if code in F["ban"]:
            add("FAIL", "D1", f"Row {r['row']} '{r['account']}' uses {code}: {F['ban'][code]}")
        sec = CODES[code][0]
        sgn = 1 if sec in DEBIT else -1
        T[code][0] += sgn * r["cy"]
        T[code][1] += sgn * r["py"]
        if r["entity"].upper() != "ELIM" and sgn * r["cy"] < 0 and code not in ("RE", "OCIR", "ORES", "CHGI", "TAXC", "TAXD", "OCI_N", "OCI_R", "EXC", "OINC", "NCI") and not CONTRA.search(r["account"]):
            add("WARN", "A3", f"Row {r['row']} '{r['account']}' ({code}) has the opposite balance to what is normal: {fmt(r['cy'])}. Reclassify or explain")
    for (e, a), rows in seen.items():
        if a and len(rows) > 1:
            add("WARN", "A2", f"Account '{a}'{' in ' + e if e else ''} appears more than once (rows {', '.join(map(str, rows))})")
    S = {s: [sum((T[c][i] for c in CODES if CODES[c][0] == s and c in T), D0) for i in (0, 1)] for s in SECTION}
    g = lambda c: T[c] if c in T else [D0, D0]
    d = {"assets": [S["NCA"][i] + S["CA"][i] for i in (0, 1)],
         "pbt": [S["INC"][i] - S["EXP"][i] for i in (0, 1)]}
    d["pat"] = [d["pbt"][i] - S["TAX"][i] for i in (0, 1)]
    d["tci"] = [d["pat"][i] + S["OCI"][i] for i in (0, 1)]
    d["equity"] = [S["EQ"][i] + d["tci"][i] for i in (0, 1)]
    d["eql"] = [d["equity"][i] + S["NCL"][i] + S["CL"][i] for i in (0, 1)]
    for i, y in enumerate(("CY", "PY")):
        x = d["assets"][i] - d["eql"][i]
        if abs(x) > tol:
            add("FAIL", "A3", f"Balance sheet {y} does not balance: difference {fmt(x)}")
    has_py = any(r["py"] for r in tb)
    if not has_py:
        add("WARN", "A9", "No comparatives. Fine only for a first period; movement, cash flow and ratio checks are unreliable")
    bench = max(abs(d["pbt"][0]) * Decimal("0.05"), abs(S["INC"][0]) * Decimal("0.005"))
    mat = materiality if materiality is not None else bench
    add("INFO", "MAT", f"Threshold used: {fmt(mat)}" + ("" if materiality is not None else " (larger of 5% of profit before tax and 0.5% of income; set --materiality to change)"))
    if has_py:
        # Opening reserves must equal last year's closing reserves, including last year's result.
        res = [c for c in ("RE", "OCIR", "ORES", "NCI")]
        gap = sum((g(c)[0] for c in res), D0) - sum((g(c)[1] for c in res), D0) - d["tci"][1]
        if abs(gap) > tol:
            add("WARN", "A6", f"Reserves moved by {fmt(gap)} outside this year's result. Support it (dividends, drawings, transfers) or correct the opening balance")
        for c in CODES:
            a, b = g(c)
            if abs(a - b) > mat and mat > 0 and (b == 0 or abs(a - b) > abs(b) * Decimal("0.1")):
                pct = "new balance" if b == 0 else f"{(a - b) / abs(b) * 100:+.0f}%"
                add("INFO", "C1", f"{F['labels'].get(c, CODES[c][1])}: {fmt(b)} to {fmt(a)} ({pct}). Needs a business reason")
    for c in ("TAXC",):
        if d["pbt"][0] > mat and S["TAX"][0] <= 0 and fw != "india-nce":
            add("WARN", "A10", "Profit before tax but no tax charge. Prove why")
    if d["pbt"][0] > 0 and S["TAX"][0] > 0:
        add("INFO", "A10", f"Effective tax rate {S['TAX'][0] / d['pbt'][0] * 100:.1f}%. Reconcile to the statutory rate")
    if d["equity"][0] < 0:
        add("WARN", "GC", f"Net worth is negative ({fmt(d['equity'][0])}). Going concern needs full work")
    if S["CL"][0] > S["CA"][0]:
        add("WARN", "GC", f"Current liabilities exceed current assets by {fmt(S['CL'][0] - S['CA'][0])}. Check liquidity and going concern")
    if d["pat"][0] < 0 and d["pat"][1] < 0:
        add("WARN", "GC", "Losses in both years. Check going concern, impairment and deferred tax assets")
    if g("DTA")[0] > 0 and d["pbt"][0] < 0:
        add("WARN", "B5", "Deferred tax asset carried in a loss year. Evidence of recovery is needed")
    if g("DTA")[0] > 0 and g("DTL")[0] > 0:
        add("INFO", "D2", "Both deferred tax asset and liability shown. Check the offset rules")
    if fw.startswith("india") and g("TP")[0] > 0 and "TP_MSME" not in T:
        add("WARN", "E1", "No balance mapped to TP_MSME. Confirm vendor status letters; micro and small dues need separate disclosure")
    bor = [g("BOR_NC")[i] + g("BOR_C")[i] + g("LL_NC")[i] + g("LL_C")[i] for i in (0, 1)]
    if bor[0] > 0 and g("FIN")[0] <= 0:
        add("WARN", "B2", "Borrowings but no finance cost")
    elif sum(bor) > 0 and g("FIN")[0] > 0:
        rate = g("FIN")[0] / (sum(bor) / 2) * 100
        add("WARN" if rate > 20 or rate < 2 else "INFO", "B2", f"Implied interest rate {rate:.1f}% on average borrowings")
    if g("BOR_NC")[0] > 0 and g("BOR_C")[0] == 0:
        add("WARN", "D3", "Long-term debt but nothing due within 12 months. Check current maturities")
    if g("PPE")[0] > 0 and g("DEP")[0] <= 0:
        add("WARN", "B1", "Fixed assets but no depreciation charge")
    if g("CASH")[0] < 0:
        add("FAIL", "A7", "Cash is negative. Show an overdraft as a borrowing, or correct the books")
    if groups:
        add("INFO", "G", f"Group of {len(groups - {'ELIM'})} entities" + ("" if "ELIM" in {x.upper() for x in groups} else "; no ELIM rows, so intercompany balances are not eliminated"))
    return T, S, d, out


def order(fw):
    return {"liab": (["EQ", "NCL", "CL"], ["NCA", "CA"]), "asset": (["NCA", "CA"], ["EQ", "NCL", "CL"]),
            "us": (["CA", "NCA"], ["CL", "NCL", "EQ"])}[FRAMEWORKS[fw]["order"]]


def build(tb, fw, path, name, year_end, unit, findings, T):
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
    F = FRAMEWORKS[fw]
    label = lambda c: F["labels"].get(c, CODES[c][1])
    wb, B = Workbook(), Font(bold=True)
    top, dbl = Border(top=Side(style="thin")), Border(top=Side(style="thin"), bottom=Side(style="double"))
    NF = '#,##0;(#,##0);"-"'
    safe = lambda s: " " + s if s.startswith("=") else s  # a name must never run as a formula
    def sheet(title, cap):
        ws = wb.create_sheet(title)
        ws.append([safe(name)]); ws.append([f"{cap} {'as at' if title in ('BS',) else 'for the year ended'} {year_end}"]); ws.append([f"{F['title']}. {unit}. DRAFT, unaudited"])
        ws.append([]); ws.append(["Particulars", "Note", "Current year", "Previous year"])
        for c in ws[1] + ws[2] + ws[5]:
            c.font = B
        for c in ws[5]:
            c.fill = PatternFill("solid", fgColor="D9E5E4"); c.alignment = Alignment(horizontal="center" if c.column > 1 else "left", wrap_text=True)
        ws.column_dimensions["A"].width = 62; ws.column_dimensions["B"].width = 7
        ws.column_dimensions["C"].width = ws.column_dimensions["D"].width = 20
        ws.freeze_panes = "C6"; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0; ws.sheet_properties.pageSetUpPr.fitToPage = True
        return ws
    def put(ws, text, fx=None, style=None, indent=0, note=None):
        ws.append([text, note] + ([fx("C"), fx("D")] if fx else []))
        r = ws.max_row
        ws.cell(r, 1).alignment = Alignment(indent=indent, wrap_text=True, vertical="top")
        for c in ws[r][:4]:
            if style: c.font = B
            if c.column > 2:
                c.number_format = NF
                if style == "sub": c.border = top
                if style == "total": c.border = dbl
        return r

    ws = wb.active; ws.title = "TB"
    ws.append(["account", "code", "cy", "py", "entity", "statement code"])
    for r in tb:
        ws.append([safe(r["account"]), r["code"], float(r["cy"]), float(r["py"]), safe(r["entity"]), F["merge"].get(r["code"], r["code"])])
    n = ws.max_row
    for c in ws[1]: c.font = B
    for row in ws.iter_rows(min_row=2, min_col=3, max_col=4):
        for c in row: c.number_format = '#,##0.00;(#,##0.00);"-"'
    ws.column_dimensions["A"].width = 46
    for c in "CDEF": ws.column_dimensions[c].width = 18
    ws.freeze_panes = "A2"
    tbsum = lambda code, sgn: lambda col: f"={'-' if sgn < 0 else ''}SUMIF(TB!$F$2:$F${n},\"{code}\",TB!{col}$2:{col}${n})"
    sgn = lambda c: 1 if CODES[c][0] in DEBIT else -1
    used = lambda sec: [c for c in CODES if CODES[c][0] == sec and c in T and any(T[c])]
    pos, notes = {}, {}
    for s in [x for grp in order(fw) for x in grp] + ["INC", "EXP", "TAX", "OCI"]:
        for c in used(s): notes[c] = len(notes) + 1

    pl = sheet("PL", F["pl"]); tot = {}
    def block(ws, sec, title, sumtitle):
        put(ws, title, style="head"); a = ws.max_row + 1
        for c in used(sec): pos[c] = (ws.title, put(ws, label(c), tbsum(c, sgn(c)), indent=1, note=notes[c]))
        z = ws.max_row
        tot[sec] = (ws.title, put(ws, sumtitle, (lambda col: f"=SUM({col}{a}:{col}{z})") if z >= a else (lambda col: 0), "sub"))
    block(pl, "INC", "Income", "Total income"); block(pl, "EXP", "Expenses", "Total expenses")
    pbt = put(pl, "Profit / (loss) before tax", lambda c: f"={c}{tot['INC'][1]}-{c}{tot['EXP'][1]}", "sub")
    block(pl, "TAX", "Tax expense", "Total tax expense")
    pat = put(pl, "Profit / (loss) for the year", lambda c: f"={c}{pbt}-{c}{tot['TAX'][1]}", "total")
    if used("OCI"):
        block(pl, "OCI", "Other comprehensive income", "Total other comprehensive income")
        tci = put(pl, "Total comprehensive income for the year", lambda c: f"={c}{pat}+{c}{tot['OCI'][1]}", "total")
    else: tci = pat

    bs = sheet("BS", F["bs"]); ends = {}
    for side in order(fw):
        for s in side:
            if s == "EQ":
                put(bs, "Equity" if fw not in ("india-div1", "india-nce") else ("Shareholders' funds" if fw == "india-div1" else "Owners' funds"), style="head"); a = bs.max_row + 1
                for c in used("EQ"): pos[c] = ("BS", put(bs, label(c), tbsum(c, -1), indent=1, note=notes[c]))
                put(bs, "Result for the year (to close to reserves)", lambda c: f"=PL!{c}{tci}", indent=1)
                z = bs.max_row; tot["EQ"] = ("BS", put(bs, "Total equity", lambda c: f"=SUM({c}{a}:{c}{z})", "sub"))
            else: block(bs, s, SECTION[s], "Total " + SECTION[s].lower())
        key = "assets" if "NCA" in side else "eql"
        ends[key] = put(bs, "Total assets" if key == "assets" else "Total equity and liabilities", lambda c: "=" + "+".join(f"{c}{tot[s][1]}" for s in side), "total")

    cf = sheet("CF", "Cash Flow Statement (indirect, derived from balance movements)")
    cf["D5"] = "Previous year: take from last signed accounts"
    def line(text, f, style=None, indent=1):
        cf.append([text, None, f]); r = cf.max_row; c = cf.cell(r, 3); c.number_format = NF
        cf.cell(r, 1).alignment = Alignment(indent=0 if style else indent, wrap_text=True)
        if style:
            cf.cell(r, 1).font = c.font = B
            if f is not None: c.border = top if style == "sub" else dbl
        return r
    move = lambda c: (lambda s, r: f"={'-' if CODES[c][0] in DEBIT else ''}({s}!C{r}-{s}!D{r})")(*pos[c])
    ref = lambda c, s="": f"={s}{pos[c][0]}!C{pos[c][1]}" if c in pos else None
    cls = lambda k: [c for c in CODES if CODES[c][2] == k and c in pos]
    line("Operating activities", None, "head"); a = cf.max_row + 1
    line("Profit before tax", f"=PL!C{pbt}")
    for c, s in (("DEP", ""), ("IMP", ""), ("FIN", ""), ("IINC", "-")):
        if c in pos: line(("Less: " if s else "Add: ") + label(c), ref(c, s))
    for c in cls("WC"): line("Movement in " + label(c).lower(), move(c))
    taxmove = "".join("+(" + move(c)[1:] + ")" for c in cls("TAX"))
    line("Income tax paid (charge adjusted for tax balances)", f"=-PL!C{tot['TAX'][1]}{taxmove}")
    if used("OCI"): line("Other comprehensive income (non-cash; offset sits in the related balance)", f"=PL!C{tot['OCI'][1]}")
    o = line("Net cash from operating activities", f"=SUM(C{a}:C{cf.max_row})", "sub")
    line("Investing activities", None, "head"); a = cf.max_row + 1
    for c in cls("INV"): line("Net movement in " + label(c).lower(), move(c))
    for c in ("DEP", "IMP"):
        if c in pos: line(f"Less: {label(c).lower()} included in the movements above", ref(c, "-"))
    if "IINC" in pos: line("Interest and investment income", ref("IINC"))
    i = line("Net cash from / (used in) investing activities", f"=SUM(C{a}:C{cf.max_row})" if cf.max_row >= a else 0, "sub")
    line("Financing activities", None, "head"); a = cf.max_row + 1
    for c in cls("FIN"): line("Net movement in " + label(c).lower(), move(c))
    if "FIN" in pos: line("Finance costs", ref("FIN", "-"))
    rs = [f"(BS!C{pos[c][1]}-BS!D{pos[c][1]})" for c in cls("RES")]
    line("Dividends, drawings and other reserve movements", "=" + "+".join(rs + [f"-PL!D{tci}"]).replace("+-", "-"))
    f = line("Net cash from financing activities", f"=SUM(C{a}:C{cf.max_row})", "sub")
    net = line("Net change in cash and cash equivalents", f"=C{o}+C{i}+C{f}", "sub")
    cash = pos.get("CASH")
    op = line("Opening cash and cash equivalents", f"=BS!D{cash[1]}" if cash else 0); cl = line("Closing cash and cash equivalents", f"=C{net}+C{op}", "total")
    cf.append([]); cf.append(["To finish: gross up purchases and sale proceeds, new borrowings and repayments; remove non-cash items (new leases, unrealised exchange, capital creditors, accrued interest); apply the framework's classification of interest and dividends. Under US GAAP interest paid and received are operating."])
    cf.cell(cf.max_row, 1).alignment = Alignment(wrap_text=True)

    rt = sheet("Ratios", "Key ratios"); rt["B5"] = None; rt["E5"] = "Change"; rt["F5"] = "Explain if over 25%"
    for c in (rt["E5"], rt["F5"]): c.font = B
    rt.column_dimensions["F"].width = 20
    at = lambda k, c: f"{tot[k][0]}!{c}{tot[k][1]}" if k in tot else (f"{pos[k][0]}!{c}{pos[k][1]}" if k in pos else "0")
    plus = lambda ks, c: "(" + "+".join(at(k, c) for k in ks) + ")"
    debt = ["BOR_NC", "BOR_C", "LL_NC", "LL_C"]; cogs = ["COGS", "MAT", "PUR", "CHGI"]
    ebit = lambda c: f"(PL!{c}{pbt}+{at('FIN', c)})"
    for t, a_, b_ in [
        ("Current ratio (times)", lambda c: at("CA", c), lambda c: at("CL", c)),
        ("Debt-equity (times)", lambda c: plus(debt, c), lambda c: at("EQ", c)),
        ("Interest cover (times)", ebit, lambda c: at("FIN", c)),
        ("Return on closing equity (%)", lambda c: f"100*PL!{c}{pat}", lambda c: at("EQ", c)),
        ("Inventory turnover on closing balance (times)", lambda c: plus(cogs, c), lambda c: at("INVY", c)),
        ("Receivables turnover on closing balance (times)", lambda c: at("REV", c), lambda c: at("TR", c)),
        ("Payables turnover on closing balance (times)", lambda c: plus(["COGS", "MAT", "PUR"], c), lambda c: plus(["TP", "TP_MSME"], c)),
        ("Net capital turnover (times)", lambda c: at("REV", c), lambda c: f"({at('CA', c)}-{at('CL', c)})"),
        ("Net profit margin (%)", lambda c: f"100*PL!{c}{pat}", lambda c: at("REV", c)),
        ("Return on capital employed (%)", lambda c: "100*" + ebit(c), lambda c: f"({at('EQ', c)}+{plus(debt, c)})"),
    ]:
        rt.append([t, None] + [f'=IFERROR({a_(c)}/{b_(c)},"n/a")' for c in "CD"]); r = rt.max_row
        rt.cell(r, 5, f'=IFERROR((C{r}-D{r})/ABS(D{r}),"n/a")').number_format = "0%"
        rt.cell(r, 6, f'=IF(ISNUMBER(E{r}),IF(ABS(E{r})>0.25,"Yes","No"),"n/a")')
        for k in (3, 4): rt.cell(r, k).number_format = "0.00"
    rt.append([]); rt.append(["Schedule III turnover ratios use average balances, and the list also needs debt service coverage and return on investment. Add opening balances and principal repayments to finish them."])
    rt.cell(rt.max_row, 1).alignment = Alignment(wrap_text=True)

    ck = wb.create_sheet("Checks", 0); ck.append(["Live check", "Current year", "Previous year", "Result"])
    for t, x, y in [
        ("Trial balance nets to zero", f"=SUM(TB!C2:C{n})", f"=SUM(TB!D2:D{n})"),
        ("Assets less equity and liabilities", f"=BS!C{ends['assets']}-BS!C{ends['eql']}", f"=BS!D{ends['assets']}-BS!D{ends['eql']}"),
        ("Cash flow closing cash less balance sheet cash", f"=CF!C{cl}-{'BS!C%d' % cash[1] if cash else 0}", None)]:
        ck.append([t, x, y]); r = ck.max_row
        ck.cell(r, 4, f'=IF(AND(ABS(B{r})<=1,ABS(C{r})<=1),"OK","DIFFERENCE")')
        for k in (2, 3): ck.cell(r, k).number_format = '#,##0.00;(#,##0.00);0.00'
    ck.append([]); ck.append(["Findings when this file was built", "ID", "Severity"])
    for c in ck[1] + ck[ck.max_row]: c.font = B
    for sev, cid, msg in findings:
        ck.append([safe(msg), cid, sev]); c = ck.cell(ck.max_row, 3)
        ck.cell(ck.max_row, 1).alignment = Alignment(wrap_text=True, vertical="top")
        if sev != "INFO": c.fill = PatternFill("solid", fgColor="F4B8B0" if sev == "FAIL" else "FBE3A6")
    ck.column_dimensions["A"].width = 90
    for c in "BCD": ck.column_dimensions[c].width = 18
    wb.save(path)


def template(fw, path):
    from openpyxl import Workbook
    F = FRAMEWORKS[fw]; wb = Workbook(); ws = wb.active; ws.title = "TB"
    ws.append(["account", "code", "cy", "py", "entity"])
    c = wb.create_sheet("Codes"); c.append(["code", "section", "statement line", "normal balance"])
    for k, (s, l, _) in CODES.items():
        if k not in F["ban"] and k not in F["merge"]:
            c.append([k, SECTION[s], F["labels"].get(k, l), "debit (+)" if s in DEBIT else "credit (-)"])
    for w, cols in ((ws, {"A": 46, "B": 12, "C": 18, "D": 18, "E": 14}), (c, {"A": 12, "B": 28, "C": 58, "D": 16})):
        for k, v in cols.items(): w.column_dimensions[k].width = v
    wb.save(path)


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="cmd", required=True)
    s.add_parser("frameworks")
    t = s.add_parser("template"); t.add_argument("--framework", choices=FRAMEWORKS, required=True); t.add_argument("-o", "--out", required=True)
    for c in ("build", "check"):
        q = s.add_parser(c); q.add_argument("tb"); q.add_argument("--framework", choices=FRAMEWORKS, required=True)
        q.add_argument("--materiality", type=Decimal); q.add_argument("--tolerance", type=Decimal, default=Decimal(1))
        if c == "build":
            q.add_argument("-o", "--out", required=True); q.add_argument("--name", default="[Entity name]")
            q.add_argument("--year-end", default="[year-end]"); q.add_argument("--unit", default="Amounts in the currency and unit of the trial balance")
    a = p.parse_args(argv)
    if a.cmd == "frameworks":
        for k, v in FRAMEWORKS.items(): print(f"{k:12} {v['title']}")
        return 0
    if a.cmd == "template":
        template(a.framework, a.out); print("Saved", a.out); return 0
    try:
        tb = read_tb(a.tb)
    except (InputError, OSError) as e:
        print("Cannot read the trial balance:", e, file=sys.stderr); return 2
    T, S, d, out = analyse(tb, a.framework, a.materiality, a.tolerance)
    out.sort(key=lambda x: ("FAIL", "WARN", "INFO").index(x[0]))
    if a.cmd == "build":
        build(tb, a.framework, a.out, a.name, a.year_end, a.unit, out, T); print("Saved", a.out)
    for sev, cid, msg in out: print(f"{sev:4} {cid:4} {msg}")
    fails = sum(x[0] == "FAIL" for x in out)
    print(f"\n{fails} fail, {sum(x[0] == 'WARN' for x in out)} warn. Arithmetic only: disclosures and judgements still need review.")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
