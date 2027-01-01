"""Run: python -m unittest discover -s scripts   (from the skill folder)"""
import copy, os, subprocess, sys, tempfile, unittest
from decimal import Decimal as D
sys.path.insert(0, os.path.dirname(__file__))
import fs_tool as f
SAMPLE = os.path.join(os.path.dirname(__file__), "..", "templates", "sample-tb.csv")

def ids(tb, fw="india-div1", sev=("FAIL", "WARN")):
    return {(s, c) for s, c, _ in f.analyse(tb, fw)[3] if s in sev}

class T(unittest.TestCase):
    def setUp(self): self.tb = f.read_tb(SAMPLE)
    def row(self, name): return next(r for r in self.tb if r["account"] == name)
    def test_sample_has_no_failures(self):
        _, _, d, out = f.analyse(self.tb, "india-div1")
        self.assertFalse([x for x in out if x[0] == "FAIL"], out)
        self.assertEqual(d["assets"], d["eql"])
    def test_numbers(self):
        for s, v in [("1,23,456.50", "123456.50"), ("(500)", "-500"), ("700 Cr", "-700"), ("700 Dr", "700"), ("-", "0"), (None, "0")]:
            self.assertEqual(f.num(s, ""), D(v))
        for s in ("abc", "nan", "inf"):
            with self.assertRaises(f.InputError): f.num(s, "")
    def test_unbalanced(self):
        self.row("Sales")["cy"] += 900
        self.assertIn(("FAIL", "A1"), ids(self.tb))
    def test_unmapped_and_suspense(self):
        self.row("Sales")["code"] = "XX"; self.row("GST input credit")["account"] = "Suspense"
        m = [x[2] for x in f.analyse(self.tb, "india-div1")[3] if x[0] == "FAIL"]
        self.assertTrue(any("unknown code XX" in x for x in m)); self.assertTrue(any("Suspense" in x for x in m))
    def test_framework_rules(self):
        self.row("Plant and machinery")["code"] = "ROU"
        self.assertIn(("FAIL", "D1"), ids(self.tb)); self.assertNotIn(("FAIL", "D1"), ids(self.tb, "ifrs"))
    def test_opening_reserves(self):
        # Prior surplus 1,650,000 + prior profit 465,000 = 2,115,000; 2,035,000 brought forward, so 80,000 left.
        m = [x[2] for x in f.analyse(self.tb, "india-div1")[3] if x[1] == "A6"]
        self.assertIn("80,000", m[0])
    def test_entity_level_balance(self):
        a, b = self.tb, copy.deepcopy(self.tb)
        for r in a: r["entity"] = "A"
        for r in b: r["entity"] = "B"
        a[0]["cy"] += 50; b[0]["cy"] -= 50   # errors that hide each other in the group total
        self.assertIn(("FAIL", "A1"), ids(a + b))
    def test_recalculated_workbook(self):
        from openpyxl import load_workbook
        import shutil
        if not shutil.which("libreoffice"): self.skipTest("LibreOffice not installed")
        with tempfile.TemporaryDirectory() as t:
            jobs = []
            for fw in f.FRAMEWORKS:
                o = os.path.join(t, fw + ".xlsx")
                self.assertEqual(f.main(["build", SAMPLE, "--framework", fw, "--name", "=Bad()", "-o", o]), 0); jobs.append(o)
            subprocess.run(["libreoffice", "--headless", "--convert-to", "xlsx", "--outdir", os.path.join(t, "r")] + jobs, check=True, capture_output=True, timeout=100)
            for fw in f.FRAMEWORKS:
                wb = load_workbook(os.path.join(t, "r", fw + ".xlsx"), data_only=True)
                self.assertEqual([wb["Checks"].cell(r, 4).value for r in (2, 3, 4)], ["OK"] * 3, fw)
                for ws in wb:
                    for row in ws.iter_rows(values_only=True):
                        self.assertFalse([v for v in row if isinstance(v, str) and v.startswith("#")], (fw, ws.title, row))
if __name__ == "__main__": unittest.main()
