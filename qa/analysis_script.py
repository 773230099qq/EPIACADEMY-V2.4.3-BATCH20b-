#!/usr/bin/env python3
"""EPIACADEMY - Outbreak Investigation Laboratory 01 - reproducible analysis.
SYNTHETIC training data only. Standard library only (Python 3.8+).

Run:  python3 analysis_script.py
Reads  ./raw/   (never written to; SHA-256 checked before and after)
Writes ./output/cleaned_line_list.csv, audit_log.csv, analysis_results.csv, epi_curve.csv
Every change to a record is one row in audit_log.csv. No record is silently dropped.
"""
import csv, hashlib, math, os
from collections import Counter, defaultdict
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
RAW, OUT = os.path.join(HERE, "raw"), os.path.join(HERE, "output")
START, END = date(2026, 10, 26), date(2026, 11, 15)
RAW_FILES = ["outbreak_line_list.csv", "exposure_history.csv", "population_denominators.csv", "data_dictionary.csv"]
Z = 1.959964


def sha(path):
    with open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def read(name):
    with open(os.path.join(RAW, name), newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def write(name, cols, rows):
    with open(os.path.join(OUT, name), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, cols, lineterminator="x01n"); w.writeheader(); w.writerows(rows)


def pdate(s):
    try:
        return date.fromisoformat(s)
    except (ValueError, TypeError):
        return None


def clean(raw):
    """Return (cleaned rows, audit rows). Does not modify `raw`."""
    audit, out = [], []

    def log(rule, r, field, old, new, action, reason, review="no"):
        audit.append(dict(change_id=f"C-{len(audit) + 1:04d}", rule_id=rule, record_id=r["record_id"],
                          person_id=r["person_id"], field=field, old_value=old, new_value=new,
                          action=action, reason=reason, needs_field_review=review))

    content = lambda r: tuple(v for k, v in r.items() if k != "record_id")
    by_person = defaultdict(list)
    for r in raw:
        by_person[r["person_id"]].append(r)
    for pid in sorted(by_person):
        recs = by_person[pid]                      # file order = order of entry
        keep = dict(recs[0]); keep["needs_field_review"] = "no"
        for d in recs[1:]:
            if content(d) == content(recs[0]):
                log("R1_exact_duplicate", d, "record", "present", "removed", "removed_duplicate",
                    f"Identical copy of {recs[0]['record_id']}")
            else:
                diff = [k for k in d if k != "record_id" and d[k] != recs[0][k]]
                keep["needs_field_review"] = "yes"
                log("R2_conflicting_duplicate", d, ";".join(diff), ";".join(d[k] for k in diff),
                    ";".join(recs[0][k] for k in diff), "set_aside_pending_review",
                    f"Same person as {recs[0]['record_id']} but values differ. First-entered record kept for now; "
                    "not deleted - field team must confirm", "yes")
        out.append(keep)

    for r in out:
        try:
            a = int(r["age_years"])
        except ValueError:
            a = None
        if a is None or not 0 <= a <= 110:
            log("R3_impossible_age", r, "age_years", r["age_years"], "", "set_to_missing", "Age outside 0-110", "yes")
            r["age_years"] = ""
        o, d = pdate(r["onset_date"]), pdate(r["report_or_interview_date"])
        if o and d and o > d:
            log("R4_onset_after_report", r, "onset_date", r["onset_date"], "", "set_to_missing",
                "Onset is after the report/interview date", "yes")
            r["onset_date"] = ""; r["needs_field_review"] = "yes"
        o = pdate(r["onset_date"])
        stools = int(r["loose_stools_24h"])
        if stools < 3:
            status = "not_case"
        elif o is None:
            status = "case_onset_unknown"
        elif START <= o <= END:
            status = "case"
        else:
            status = "not_case"
        r["case_status_derived"] = status
        field_yes = r["classified_as_case"] == "yes"
        if field_yes != (status != "not_case"):
            why = ("fewer than 3 loose stools in 24 h" if stools < 3 else
                   "onset outside 2026-10-26 to 2026-11-15" if status == "not_case" else
                   "meets clinical, time and place criteria")
            log("R5_case_definition", r, "case_status_derived", "field: " + r["classified_as_case"], status,
                "reclassified", "Case definition applied uniformly: " + why)
    out.sort(key=lambda r: r["record_id"])
    return out, audit


def risk(c, n):
    return c / n if n else float("nan")


def rr_rd(a, n1, c, n0):
    """Risk ratio and risk difference with 95% CI (log method / Wald)."""
    r1, r0 = risk(a, n1), risk(c, n0)
    rr = r1 / r0
    se = math.sqrt(1 / a - 1 / n1 + 1 / c - 1 / n0)
    rd = r1 - r0
    sd = math.sqrt(r1 * (1 - r1) / n1 + r0 * (1 - r0) / n0)
    return rr, rr * math.exp(-Z * se), rr * math.exp(Z * se), rd, rd - Z * sd, rd + Z * sd


def two_by_two(people, expo, var, is_case):
    a = n1 = c = n0 = miss = 0
    for p in people:
        e = expo.get(p["person_id"], {}).get(var, "")
        if e == "yes":
            n1 += 1; a += is_case(p)
        elif e == "no":
            n0 += 1; c += is_case(p)
        else:
            miss += 1
    return a, n1, c, n0, miss


def analyse(cleaned, expo_rows, den_rows):
    res = []

    def add(section, measure, group, num="", den="", value="", lo="", hi="", note=""):
        f = lambda x: x if isinstance(x, (str, int)) else round(x, 4)
        res.append(dict(section=section, measure=measure, group=group, numerator=num, denominator=den,
                        value=f(value), ci95_low=f(lo), ci95_high=f(hi), note=note))

    expo = {e["person_id"]: e for e in expo_rows}
    surv = [r for r in cleaned if r["data_source"] == "household_survey"]
    fac = [r for r in cleaned if r["data_source"] == "facility_report"]
    main_case = lambda p: p["case_status_derived"] != "not_case"

    def block(section, people, is_case, note):
        n_case = sum(is_case(p) for p in people)
        add(section, "attack_rate_percent", "all surveyed", n_case, len(people), 100 * risk(n_case, len(people)),
            note="Denominator = all persons surveyed (ill + well). " + note)
        for var in ("drank_source_A", "drank_source_B"):
            a, n1, c, n0, miss = two_by_two(people, expo, var, is_case)
            rr, rl, rh, rd, dl, dh = rr_rd(a, n1, c, n0)
            add(section, "attack_rate_percent", var + "=yes", a, n1, 100 * a / n1)
            add(section, "attack_rate_percent", var + "=no", c, n0, 100 * c / n0)
            add(section, "risk_ratio", var, value=rr, lo=rl, hi=rh, note=f"{miss} persons with unknown exposure excluded")
            add(section, "risk_difference_percent_points", var, value=100 * rd, lo=100 * dl, hi=100 * dh)

    block("2_main_analysis", surv, main_case, "Cases = case + case_onset_unknown.")

    # confounding: Source B stratified by Source A, Mantel-Haenszel summary
    num = den = 0.0
    for lvl in ("yes", "no"):
        stratum = [p for p in surv if expo[p["person_id"]]["drank_source_A"] == lvl]
        a, n1, c, n0, _ = two_by_two(stratum, expo, "drank_source_B", main_case)
        add("3_confounding", "risk_ratio", f"drank_source_B within drank_source_A={lvl}", f"{a}/{n1}", f"{c}/{n0}",
            rr_rd(a, n1, c, n0)[0], note="numerator/denominator columns show exposed and unexposed cases/persons")
        t = n1 + n0
        num += a * n0 / t; den += c * n1 / t
    add("3_confounding", "risk_ratio_mantel_haenszel", "drank_source_B adjusted for drank_source_A", value=num / den,
        note="Compare with the crude risk ratio for Source B in section 2")
    for lvl in ("yes", "no"):
        stratum = [p for p in surv if expo[p["person_id"]]["home_water_treatment"] == lvl]
        a, n1, c, n0, _ = two_by_two(stratum, expo, "drank_source_A", main_case)
        add("3_confounding", "risk_ratio", f"drank_source_A within home_water_treatment={lvl}", f"{a}/{n1}", f"{c}/{n0}",
            rr_rd(a, n1, c, n0)[0], note="Check for effect modification")

    block("4_sensitivity_exclude_onset_unknown", [p for p in surv if p["case_status_derived"] != "case_onset_unknown"],
          main_case, "Persons with unknown onset removed.")
    block("5_sensitivity_exclude_needs_review", [p for p in surv if p["needs_field_review"] != "yes"],
          main_case, "Records awaiting field review removed.")

    # facility reports with population denominators (two denominators shown on purpose)
    fz = Counter(p["zone"] for p in fac if main_case(p))
    for d in den_rows:
        k = fz[d["zone"]]
        for col, label in (("population_census_2019", "census 2019"), ("population_estimate_2026", "estimate 2026")):
            n = int(d[col])
            add("6_facility_cases_per_1000", "reported_cases_per_1000", f"{d['zone']} | {d['main_water_source']} | {label}",
                k, n, 1000 * k / n, note="Reported cases only - under-reporting likely. Not comparable with survey attack rates.")

    # person
    def grp(a):
        return "unknown" if a == "" else "0-4" if int(a) < 5 else "5-14" if int(a) < 15 else "15-49" if int(a) < 50 else "50+"
    for label, key in (("age_group", lambda p: grp(p["age_years"])), ("sex", lambda p: p["sex"]), ("zone", lambda p: p["zone"])):
        tot, cs = Counter(key(p) for p in surv), Counter(key(p) for p in surv if main_case(p))
        for g in sorted(tot):
            add("7_person_place_survey", "attack_rate_percent", f"{label}={g}", cs[g], tot[g], 100 * risk(cs[g], tot[g]))

    # time
    curve = Counter()
    for p in cleaned:
        if p["case_status_derived"] == "case":
            curve[(p["onset_date"], p["data_source"])] += 1
    days = [date.fromordinal(START.toordinal() + i).isoformat() for i in range(21)]
    epi = [dict(onset_date=d, household_survey_cases=curve[(d, "household_survey")],
                facility_report_cases=curve[(d, "facility_report")],
                total=curve[(d, "household_survey")] + curve[(d, "facility_report")]) for d in days]
    unknown = sum(p["case_status_derived"] == "case_onset_unknown" for p in cleaned)
    add("8_time", "cases_on_epi_curve", "all sources", sum(e["total"] for e in epi), "", "",
        note=f"{unknown} cases with unknown onset cannot be plotted")
    peak = max(epi, key=lambda e: e["total"])
    add("8_time", "peak_onset_date", "all sources", peak["total"], "", peak["onset_date"])
    return res, epi


def main():
    os.makedirs(OUT, exist_ok=True)
    before = {n: sha(os.path.join(RAW, n)) for n in RAW_FILES}
    raw = read("outbreak_line_list.csv")
    cleaned, audit = clean(raw)
    res, epi = analyse(cleaned, read("exposure_history.csv"), read("population_denominators.csv"))
    head = []
    for src in ("household_survey", "facility_report"):
        rr = [r for r in raw if r["data_source"] == src]
        head.append(dict(section="1_data_management", measure="records_in_raw_file", group=src, numerator=len(rr),
                         denominator="", value="", ci95_low="", ci95_high="", note=""))
        head.append(dict(section="1_data_management", measure="unique_persons", group=src,
                         numerator=len({r["person_id"] for r in rr}), denominator="", value="", ci95_low="", ci95_high="",
                         note="Records are not persons"))
    for rule, k in sorted(Counter(a["rule_id"] for a in audit).items()):
        head.append(dict(section="1_data_management", measure="audit_entries", group=rule, numerator=k, denominator="",
                         value="", ci95_low="", ci95_high="", note=""))
    for st, k in sorted(Counter((r["data_source"], r["case_status_derived"]) for r in cleaned).items()):
        head.append(dict(section="1_data_management", measure="persons_by_derived_status", group=" | ".join(st),
                         numerator=k, denominator="", value="", ci95_low="", ci95_high="", note=""))
    write("cleaned_line_list.csv", list(cleaned[0]), cleaned)
    write("audit_log.csv", list(audit[0]), audit)
    write("analysis_results.csv", list(res[0]), head + res)
    write("epi_curve.csv", list(epi[0]), epi)
    after = {n: sha(os.path.join(RAW, n)) for n in RAW_FILES}
    assert before == after, "RAW FILES WERE MODIFIED"
    print(f"raw records {len(raw)} -> persons {len(cleaned)} | audit entries {len(audit)} | raw files unchanged: True")


if __name__ == "__main__":
    main()

