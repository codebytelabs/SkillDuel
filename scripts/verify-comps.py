import sys
from pathlib import Path
import openpyxl

path = Path("/Users/vishnuvardhanmedara/SkillDuel/docs/skillduel_comps_2027.xlsx")
if not path.exists():
    sys.exit(f"Missing workbook: {path}")

wb = openpyxl.load_workbook(path, data_only=False)
expected_sheets = ["Public Skill & Talent Comps", "Private Comps & Unit Economics"]
assert wb.sheetnames == expected_sheets, f"Unexpected sheets: {wb.sheetnames}"

ws1 = wb[expected_sheets[0]]
s1_formulas, s1_comments = 0, 0
for row in ws1.iter_rows():
    for c in row:
        if isinstance(c.value, str) and c.value.startswith("="):
            s1_formulas += 1
            for err in ("#REF!", "#DIV/0!", "#VALUE!", "#NAME?"):
                assert err not in c.value, f"Formula error in {c.coordinate}: {c.value}"
        elif isinstance(c.value, (int, float)):
            assert c.comment is not None and len(c.comment.text.strip()) > 10, (
                f"Missing source comment on hardcoded input {c.coordinate}={c.value}"
            )
            s1_comments += 1

assert s1_formulas >= 55, f"Expected >=55 formulas on Sheet 1, got {s1_formulas}"
assert s1_comments >= 30, f"Expected >=30 commented inputs on Sheet 1, got {s1_comments}"

ws2 = wb[expected_sheets[1]]
s2_formulas, s2_comments = 0, 0
for row in ws2.iter_rows():
    for c in row:
        if isinstance(c.value, str) and c.value.startswith("="):
            s2_formulas += 1
        elif isinstance(c.value, (int, float)):
            assert c.comment is not None and len(c.comment.text.strip()) > 8, (
                f"Missing source comment on Sheet 2 input {c.coordinate}={c.value}"
            )
            s2_comments += 1

assert s2_formulas >= 12, f"Expected >=12 formulas on Sheet 2, got {s2_formulas}"
print(f"COMPS VERIFICATION PASSED (Sheet1: {s1_formulas} formulas, {s1_comments} commented inputs; Sheet2: {s2_formulas} formulas, {s2_comments} commented inputs)")
