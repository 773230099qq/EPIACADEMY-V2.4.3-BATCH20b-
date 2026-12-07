#!/usr/bin/env node
/* Equivalence test: new data-driven calculators vs the 15 verified numeric
   assertions from the legacy platform's smoke harness (calc1–calc12). */
const fs = require("fs");
const path = require("path");
const CALC = require(path.join(__dirname, "..", "site", "calculators.js"));
const defs = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "calculators.json"), "utf8"));

const byLegacy = {};
defs.forEach(d => { byLegacy[d.legacy_ref] = d; });

const byId = {};
defs.forEach(d => { byId[d.id] = d; });

const cases = [
  ["calc1", { c1a: "20", c1b: "500" }, "Incidence = 0.0400"],
  ["calc2", { c2a: "25", c2b: "1000" }, "Prevalence = 2.50%"],
  ["calc3", { c3a: "12", c3b: "120" }, "CFR = 10.00%"],
  ["calc4", { c4a: "48", c4b: "120" }, "Attack rate = 40.00%"],
  ["calc5", { c5a: "0.4", c5b: "0.2" }, "RR = 2.000"],
  ["calc6", { c6a: "30", c6b: "70", c6c: "20", c6d: "80" }, "OR = 1.714"],
  ["calc7", { c7a: "45", c7b: "10", c7c: "5", c7d: "140" }, "Sens 90.0%"],
  ["calc8", { c8a: "0.5", c8b: "0.05" }, "n ≈ 385"],
  ["calc9", { c9a: "30", c9b: "200" }, "p=15.00%"],
  ["calc10", { c10a: "0.05", c10b: "0.4" }, "VE = 87.5%"],
  ["calc11", { c11a: "20", c11b: "500" }, "Rate = 40.00"],
  ["calc12", { c12a: "0.02", c12b: "1000", c12c: "0.10", c12d: "3000" }, "Standardised rate = 0.0800"],
  ["calc3", { c3a: "0", c3b: "0" }, "Protection: denominator 0"],
  ["calc3", { c3a: "130", c3b: "120" }, "deaths cannot exceed cases"],
  ["calc9", { c9a: "250", c9b: "200" }, "Protection: require 0 <= cases <= n"]
];

let fails = 0;
cases.forEach(([ref, inputs, expect]) => {
  const out = CALC.compute(byLegacy[ref], inputs);
  const ok = out.includes(expect);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${ref} [${Object.values(inputs)}] -> "${out.slice(0, 60)}"${ok ? "" : "  expected: " + expect}`);
});

console.log(fails === 0 ? "\nALL 15 EQUIVALENCE ASSERTIONS PASSED" : `\n${fails} FAILED`);
process.exit(fails === 0 ? 0 : 1);
