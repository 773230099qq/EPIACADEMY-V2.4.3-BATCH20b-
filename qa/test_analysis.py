#!/usr/bin/env python3
"""Tests for Laboratory 01. Run:  python3 -m unittest test_analysis -v"""
import csv, hashlib, os, subprocess, sys, unittest
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import analysis_script as A


def rd(folder, name):
    with open(os.path.join(HERE, folder, name), newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def hashes(folder):
    p = os.path.join(HERE, folder)
    return {n: hashlib.sha256(open(os.path.join(p, n), "rb").read()).hexdigest() for n in sorted(os.listdir(p))}


class Lab01(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw_before = hashes("raw")
        subprocess.run([sys.executable, os.path.join(HERE, "analysis_script.py")], check=True, capture_output=True)
        cls.out1 = hashes("output")
        subprocess.run([sys.executable, os.path.join(HERE, "analysis_script.py")], check=True, capture_output=True)
        cls.raw, cls.clean = rd("raw", "outbreak_line_list.csv"), rd("output", "cleaned_line_list.csv")
        cls.audit, cls.res = rd("output", "audit_log.csv"), rd("output", "analysis_results.csv")
        cls.expo = {e["person_id"]: e for e in rd("raw", "exposure_history.csv")}

    def val(self, section, measure, group):
        hit = [r for r in self.res if (r["section"], r["measure"], r["group"]) == (section, measure, group)]
        self.assertEqual(len(hit), 1, (section, measure, group))
        return hit[0]

    def test_raw_files_never_modified(self):
        self.assertEqual(self.raw_before, hashes("raw"))

    def test_rerun_gives_identical_outputs(self):
        self.assertEqual(self.out1, hashes("output"))

    def test_regenerating_data_gives_identical_raw_files(self):
        subprocess.run([sys.executable, os.path.join(HERE, "generate_synthetic_data.py")], check=True, capture_output=True)
        self.assertEqual(self.raw_before, hashes("raw"))

    def test_one_row_per_person_and_nobody_lost(self):
        ids = [r["person_id"] for r in self.clean]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(set(ids), {r["person_id"] for r in self.raw})

    def test_every_removed_record_is_in_audit_log(self):
        removed = {r["record_id"] for r in self.raw} - {r["record_id"] for r in self.clean}
        logged = {a["record_id"] for a in self.audit if a["rule_id"] in ("R1_exact_duplicate", "R2_conflicting_duplicate")}
        self.assertEqual(removed, logged)
        self.assertEqual(len(self.raw) - len(self.clean), len(removed))

    def test_conflicting_duplicates_flagged_not_silently_deleted(self):
        conf = [a for a in self.audit if a["rule_id"] == "R2_conflicting_duplicate"]
        self.assertEqual(len(conf), 3)
        flagged = {r["person_id"] for r in self.clean if r["needs_field_review"] == "yes"}
        for a in conf:
            self.assertEqual(a["needs_field_review"], "yes")
            self.assertIn(a["person_id"], flagged)

    def test_every_field_change_is_logged(self):
        rawmap = {r["record_id"]: r for r in self.raw}
        changes = sum(1 for c in self.clean for k in ("age_years", "onset_date") if c[k] != rawmap[c["record_id"]][k])
        logged = sum(a["rule_id"] in ("R3_impossible_age", "R4_onset_after_report") for a in self.audit)
        self.assertEqual(changes, logged)
        self.assertGreater(changes, 0)

    def test_case_definition_applied_independently(self):
        for r in self.clean:
            s, o = int(r["loose_stools_24h"]), r["onset_date"]
            exp = "not_case" if s < 3 else "case_onset_unknown" if not o else "case" if "2026-10-26" <= o <= "2026-11-15" else "not_case"
            self.assertEqual(r["case_status_derived"], exp, r["record_id"])
        disagree = sum((r["classified_as_case"] == "yes") != (r["case_status_derived"] != "not_case") for r in self.clean)
        self.assertEqual(disagree, sum(a["rule_id"] == "R5_case_definition" for a in self.audit))

    def test_attack_rate_denominator_is_persons_at_risk_not_cases(self):
        surv = [r for r in self.clean if r["data_source"] == "household_survey"]
        for v in ("yes", "no"):
            grp = [p for p in surv if self.expo[p["person_id"]]["drank_source_A"] == v]
            cases = sum(p["case_status_derived"] != "not_case" for p in grp)
            row = self.val("2_main_analysis", "attack_rate_percent", f"drank_source_A={v}")
            self.assertEqual((int(row["numerator"]), int(row["denominator"])), (cases, len(grp)))
            self.assertGreater(int(row["denominator"]), int(row["numerator"]))
            self.assertAlmostEqual(float(row["value"]), 100 * cases / len(grp), places=3)

    def test_risk_ratio_and_difference_recomputed_by_hand(self):
        e = self.val("2_main_analysis", "attack_rate_percent", "drank_source_A=yes")
        u = self.val("2_main_analysis", "attack_rate_percent", "drank_source_A=no")
        r1, r0 = int(e["numerator"]) / int(e["denominator"]), int(u["numerator"]) / int(u["denominator"])
        rr = self.val("2_main_analysis", "risk_ratio", "drank_source_A")
        self.assertAlmostEqual(float(rr["value"]), r1 / r0, places=3)
        self.assertLess(float(rr["ci95_low"]), float(rr["value"])); self.assertGreater(float(rr["ci95_high"]), float(rr["value"]))
        self.assertAlmostEqual(float(self.val("2_main_analysis", "risk_difference_percent_points", "drank_source_A")["value"]),
                               100 * (r1 - r0), places=3)

    def test_known_2x2_gives_known_answers(self):
        rr, lo, hi, d, _, _ = A.rr_rd(48, 120, 12, 120)      # 40% vs 10%
        self.assertAlmostEqual(rr, 4.0); self.assertAlmostEqual(d, 0.30)
        self.assertTrue(lo < 4 < hi)

    def test_facility_rates_use_population_denominators(self):
        fac = Counter(r["zone"] for r in self.clean if r["data_source"] == "facility_report" and r["case_status_derived"] != "not_case")
        for d in rd("raw", "population_denominators.csv"):
            for col, lab in (("population_census_2019", "census 2019"), ("population_estimate_2026", "estimate 2026")):
                row = self.val("6_facility_cases_per_1000", "reported_cases_per_1000", f"{d['zone']} | {d['main_water_source']} | {lab}")
                self.assertAlmostEqual(float(row["value"]), 1000 * fac[d["zone"]] / int(d[col]), places=3)

    def test_epi_curve_counts_match_cases_with_known_onset(self):
        epi = rd("output", "epi_curve.csv")
        self.assertEqual(len(epi), 21)
        self.assertEqual(sum(int(e["total"]) for e in epi), sum(r["case_status_derived"] == "case" for r in self.clean))

    def test_all_rows_labelled_synthetic(self):
        for name in ("outbreak_line_list.csv", "exposure_history.csv", "population_denominators.csv"):
            self.assertTrue(all(r["data_status"] == "SYNTHETIC" for r in rd("raw", name)))


if __name__ == "__main__":
    unittest.main()

