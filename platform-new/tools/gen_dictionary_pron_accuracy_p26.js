#!/usr/bin/env node
/**
 * BATCH26 — dictionary pron accuracy corrections (F1/F5 follow-up).
 * Applies data/pron-accuracy-fix-p26.json to data/dictionary.json.
 * Deterministic, idempotent, CI-safe. FATAL guards on prestate.
 * Conventions preserved: 1-space indent, key order id,en,ar,pron,cat,example,exampleAr,
 * trailing newline preserved as-is (file has none; we re-serialize exactly like prior tools).
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const DICT = path.join(ROOT, "data", "dictionary.json");
const FIX = path.join(ROOT, "data", "pron-accuracy-fix-p26.json");
const DATE_CONSTANT = "2026-12-08";

const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const ARABIC_RE = /[\u0600-\u06FF]/;

const raw = fs.readFileSync(DICT, "utf8");
const pre = raw.toString();
const dict = JSON.parse(pre);
const fix = JSON.parse(fs.readFileSync(FIX, "utf8"));

const FATAL = msg => { console.error("FATAL: " + msg); process.exit(1); };
if (dict.length !== 1000) FATAL("dictionary length " + dict.length + " != 1000");
if (!fix.corrections || fix.corrections_total !== fix.corrections.length) FATAL("fix manifest count mismatch");
if (fix.date_constant !== DATE_CONSTANT) FATAL("date constant mismatch");

const KEY_ORDER = ["id", "en", "ar", "pron", "cat", "example", "exampleAr"];
let applied = 0, already = 0, skipped = 0;

for (const c of fix.corrections) {
  const t = dict.find(x => x.id === c.id);
  if (!t) FATAL("term id " + c.id + " not found");
  const keys = Object.keys(t);
  if (keys.join(",") !== KEY_ORDER.join(",")) FATAL("term " + c.id + " key order mismatch: " + keys.join(","));
  if (t.pron === c.after) { already++; continue; }
  if (t.pron !== c.before) FATAL("term " + c.id + " pron is neither before ('" + c.before + "') nor after ('" + c.after + "'): '" + t.pron + "'");
  if (!c.after || !ARABIC_RE.test(c.after) || /[A-Za-z0-9]/.test(c.after)) FATAL("term " + c.id + " target not Arabic-only");
  // re-insert pron at its canonical position (rebuild object in KEY_ORDER)
  const rebuilt = {};
  for (const k of KEY_ORDER) rebuilt[k] = k === "pron" ? c.after : t[k];
  Object.assign(t, rebuilt);
  applied++;
}

if (applied + already !== fix.corrections.length) FATAL("accounting mismatch: applied=" + applied + " already=" + already);

// global post-conditions
for (const t of dict) {
  if (typeof t.pron !== "string" || !t.pron) FATAL("term " + t.id + " pron empty");
  if (/[A-Za-z0-9]/.test(t.pron)) FATAL("term " + t.id + " pron has Latin/digit chars");
  if (!ARABIC_RE.test(t.pron)) FATAL("term " + t.id + " pron not Arabic");
}

const out = JSON.stringify(dict, null, 1) + (pre.endsWith("\n") ? "\n" : "");
fs.writeFileSync(DICT, out);
console.log("BATCH26 pron accuracy corrections: applied=" + applied + " already=" + already + " of " + fix.corrections.length);
console.log("dictionary pre-sha:", sha(Buffer.from(pre)));
console.log("dictionary post-sha:", sha(Buffer.from(out)));
console.log("dictionary bytes:", Buffer.byteLength(out));
