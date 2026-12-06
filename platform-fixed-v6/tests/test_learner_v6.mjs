// Learner-perspective tests for OUTB-101 + OUTB-102 + Rubric/Decision Engine as shipped
// in EPIACADEMY-Platform-Fixed-v6.html. Runs the ACTUAL lesson code extracted from the
// shipped module (edited_module_v6.mjs) and the ACTUAL persistence shim (edited_shim_v6.js).
// No browser: VM-simulated React/DOM (Node 22). Browser-level checks remain on the
// manual checklist (tests/MANUAL-BROWSER-CHECKLIST.md).
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert";

let passed = 0, failed = 0;
function T(name, fn) {
  try { fn(); console.log("PASS " + name); passed++; }
  catch (e) { failed++; console.log("FAIL " + name + " :: " + e.message); }
}
function TA(name, fn) {
  return fn().then(() => { console.log("PASS " + name); passed++; })
    .catch((e) => { failed++; console.log("FAIL " + name + " :: " + e.message); });
}

// ---------- extract the actual lesson blocks from the shipped module ----------
const mod = fs.readFileSync("edited_module_v6.mjs", "utf8");
const start = mod.indexOf("const LS1DATA");
const end = mod.indexOf("function fY()");
assert.ok(start > 0 && end > start, "lesson block located in shipped module");
const lessonCode = mod.slice(start, end);

// ---------- platform stubs: capture (type, props) exactly as the jsx runtime receives them ----------
function el(type) {
  return function () { return { type, props: arguments[1] || {}, key: arguments[1] && arguments[1].key }; };
}
const En = {
  _cells: null, _dirty: false, _cursor: 0,
  useState(init) {
    const i = En._cursor++;
    if (i >= En._cells.length) En._cells.push(init);
    const set = (v) => { En._cells[i] = typeof v === "function" ? v(En._cells[i]) : v; En._dirty = true; };
    return [En._cells[i], set];
  },
};
const sandbox = {
  En, D: el("el"), B: el("els"), vn: el("section"), nn: el("card"), f0: el("stat"),
  console, Math, Object, JSON, Number, String, Array, Boolean,
};
vm.createContext(sandbox);
vm.runInContext(lessonCode + "\n;globalThis.__LS = { LS1DATA, LS1EX, LS1MAIN, LS2DATA, LS2EX, LS2MAIN, RUBDATA, RUBENGINE, RUBMAIN };", sandbox);
const LS1DATA = JSON.parse(JSON.stringify(sandbox.__LS.LS1DATA));
const LS1EX = sandbox.__LS.LS1EX;
const LS1MAIN = sandbox.__LS.LS1MAIN;
const LS2DATA = JSON.parse(JSON.stringify(sandbox.__LS.LS2DATA));
const LS2EX = sandbox.__LS.LS2EX;
const LS2MAIN = sandbox.__LS.LS2MAIN;
const RUBDATA = JSON.parse(JSON.stringify(sandbox.__LS.RUBDATA));
const RUBENGINE = sandbox.__LS.RUBENGINE;
const RUBMAIN = sandbox.__LS.RUBMAIN;

function freshState() { En._cells = null; }
function makeRenderer(comp) {
  return function () {
    if (!En._cells) En._cells = [];
    En._dirty = true; let tree, guard = 0;
    while (En._dirty) {
      En._dirty = false;
      if (++guard > 100) throw new Error("render loop guard");
      En._cursor = 0;
      tree = comp();
    }
    return tree;
  };
}
const renderLS1EX = makeRenderer(LS1EX);
const renderLS2EX = makeRenderer(LS2EX);
const renderRUB = makeRenderer(RUBENGINE);
function walk(node, fn) {
  if (!node || typeof node !== "object") return;
  fn(node);
  const ch = node.props && node.props.children;
  if (Array.isArray(ch)) ch.forEach((c) => walk(c, fn));
  else if (ch) walk(ch, fn);
}
function findButtons(tree) {
  const out = [];
  walk(tree, (n) => { if (n.type === "el" && n.props && typeof n.props.onClick === "function") out.push(n); });
  return out;
}
function feedbackOf(card) {
  return (card.props.children || []).find((c) => c && c.props && typeof c.props.className === "string"
    && (c.props.className.includes("ok-soft") || c.props.className.includes("danger-soft")));
}

// =====================================================================
// PART 1 — OUTB-101 regression (Batch A/A1 model, unchanged behavior)
// =====================================================================
T("L1 data model complete: 5 outcomes (Bloom-labelled), 4 prereqs, 8 opdefs, 2 worked examples, 7 SOP steps", () => {
  assert.strictEqual(LS1DATA.outcomes.length, 5);
  for (const o of LS1DATA.outcomes) { assert.ok(o[0].length > 40); assert.ok(/Understand|Apply|Analyse|Evaluate/.test(o[1])); }
  assert.strictEqual(LS1DATA.prereq.length, 4);
  assert.strictEqual(LS1DATA.opdefs.length, 8);
  assert.strictEqual(LS1DATA.worked.length, 2);
  assert.strictEqual(LS1DATA.sop.length, 7);
});
T("L2 references R1-R4 complete with access dates; 4 claim->source mappings resolve to real refs", () => {
  assert.deepStrictEqual(LS1DATA.refs.map((r) => r.id), ["R1", "R2", "R3", "R4"]);
  for (const r of LS1DATA.refs) {
    assert.ok(r.cite.length > 40, r.id + " cite");
    assert.ok(r.used.length > 10, r.id + " used-for");
    assert.ok(/Accessed December 2026/.test(r.cite), r.id + " access date");
  }
  assert.strictEqual(LS1DATA.claims.length, 4);
  const ids = new Set(LS1DATA.refs.map((r) => r.id));
  for (const c of LS1DATA.claims) for (const m of c[1].split(/,\s*/)) assert.ok(ids.has(m), "mapping " + m);
});
T("L3 knowledge checks: 5 questions, valid answer keys, BOTH ok and no feedback present", () => {
  assert.strictEqual(LS1DATA.questions.length, 5);
  for (let i = 0; i < 5; i++) {
    const q = LS1DATA.questions[i];
    assert.ok(q.t.length > 20, "stem Q" + (i + 1));
    if (q.numeric !== undefined) assert.strictEqual(typeof q.numeric, "number");
    else { assert.ok(q.opts.length >= 3, "options Q" + (i + 1)); assert.ok(q.correct >= 0 && q.correct < q.opts.length, "key Q" + (i + 1)); }
    assert.ok(q.ok && q.ok.length > 40, "ok feedback Q" + (i + 1));
    assert.ok(q.no && q.no.length > 40, "no feedback Q" + (i + 1));
  }
});
T("L4 transfer scenario: new setting (village wedding), 4 tasks, 4 model answers, causal-limitation teaching point", () => {
  const t = LS1DATA.transfer;
  assert.ok(t, "transfer exists");
  assert.ok(/village outbreak after a wedding/.test(t.intro), "setting differs from explanation + field scenario");
  assert.strictEqual(t.tasks.length, 4);
  assert.strictEqual(t.answer.length, 4);
  assert.ok(/consistent with a point-source exposure, but consistency is not proof/.test(t.answer[3]), "no causal overreach");
  assert.ok(/hypoth/.test(t.answer[3]), "framed as hypothesis");
});
T("L5 arithmetic of lesson + transfer scenario internally consistent", () => {
  assert.strictEqual(70 - 5 - 4, 61);
  assert.strictEqual(61 - 6, 55);
  assert.strictEqual((55 / 61 * 100).toFixed(1), "90.2");
  assert.strictEqual(2 + 8 + 18 + 16 + 9 + 2, 55);
  const minus = new RegExp("\\u2212", "g");
  const a0 = LS1DATA.transfer.answer[0].replace(minus, "-");
  assert.ok(/40 - 3 .+ - 2 .+ - 1 .+ = 34/.test(a0), a0);
  const a1 = LS1DATA.transfer.answer[1].replace(minus, "-");
  assert.ok(/34 - 3 .+ - 1 .+ = 30/.test(a1), a1);
  assert.strictEqual(4 + 19 + 5 + 2, 30);
});

// ---------- learner interactions on the ACTUAL component ----------
function cardOf(tree, qi) { return tree.props.children.find((c) => c && c.key === "q" + qi); }
function radioGroup(card) { return (card.props.children || []).find((c) => c && c.type === "els" && Array.isArray(c.props.children)); }
function checkBtn(card) { return (card.props.children || []).find((c) => c && c.props && c.props.children === "Check answer"); }
function interactEX(renderFn, questions, qi, answer) {
  const q = questions[qi];
  let tree = renderFn();
  const card = cardOf(tree, qi);
  if (q.numeric !== undefined) {
    const input = (card.props.children || []).find((c) => c && c.props && c.props["aria-label"] === "Your answer");
    input.props.onChange({ target: { value: String(answer) } });
  } else {
    radioGroup(card).props.children[answer].props.children[0].props.onChange();
  }
  tree = renderFn();
  checkBtn(cardOf(tree, qi)).props.onClick();
  tree = renderFn();
  return cardOf(tree, qi);
}
const interact = (qi, answer) => interactEX(renderLS1EX, LS1DATA.questions, qi, answer);
T("L6 answering all 5 correctly -> '5 of 5 checked (5 attempted)'", () => {
  freshState();
  const qs = LS1DATA.questions;
  for (let qi = 0; qi < 5; qi++) {
    const card = interact(qi, qs[qi].numeric !== undefined ? qs[qi].numeric : qs[qi].correct);
    const fb = feedbackOf(card);
    assert.ok(fb && fb.props.className.includes("ok-soft"), "Q" + (qi + 1) + " correct feedback");
  }
  const tree = renderLS1EX();
  const score = tree.props.children.find((c) => c && c.key === "score");
  assert.ok(/5 of 5 checked \(5 attempted\)/.test(score.props.children), score.props.children);
});
T("L7 wrong answer on Q1 -> 'Not yet.' + corrective feedback; score counts the error", () => {
  freshState();
  const card = interact(0, 0);
  const fb = feedbackOf(card);
  assert.ok(fb && fb.props.className.includes("danger-soft"), "danger feedback rendered");
  const txt = JSON.stringify(fb.props.children);
  assert.ok(txt.includes("Not yet."), txt.slice(0, 80));
  assert.ok(txt.includes(LS1DATA.questions[0].no.slice(0, 25)), "explanatory text included");
  const tree = renderLS1EX();
  const score = tree.props.children.find((c) => c && c.key === "score");
  assert.ok(/0 of 5 checked \(1 attempted\)/.test(score.props.children), score.props.children);
});
T("L8 numeric question: 4 -> correct; -4, 0, 3, 5 -> incorrect (no negative passes)", () => {
  for (const attempt of ["-4", "0", "3", "5", "4"]) {
    freshState();
    const card = interact(2, attempt);
    const fb = feedbackOf(card);
    const expectOk = Number(attempt) === 4;
    assert.ok(expectOk ? fb.props.className.includes("ok-soft") : fb.props.className.includes("danger-soft"), "attempt " + attempt);
  }
});
T("L9 Check buttons disabled until the learner answers", () => {
  freshState();
  const tree = renderLS1EX();
  const cards = tree.props.children.filter((c) => c && c.key && /^q\d$/.test(c.key));
  assert.strictEqual(cards.length, 5);
  for (const card of cards) {
    const btn = (card.props.children || []).find((c) => c && c.props && c.props.children === "Check answer");
    assert.strictEqual(btn.props.disabled, true, card.key);
  }
});
T("L10 lesson page renders 13 sections; transfer immediately before Knowledge Checks; model answer present", () => {
  const tree = LS1MAIN({ mark: () => {}, done: false });
  const secs = tree.props.children;
  assert.strictEqual(secs.length, 13, "section count: 12 pre-transfer + transfer");
  const titles = secs.map((s) => s.props.title);
  const iT = titles.findIndex((t) => /Transfer Scenario/.test(t));
  const iK = titles.findIndex((t) => /Knowledge Checks/.test(t));
  assert.ok(iT > 0 && iK === iT + 1, "transfer before checks: " + titles.join(" | "));
  assert.ok(JSON.stringify(secs[iT]).includes("Model answer"), "model answer present in transfer section");
});
T("L11 completion button wires to platform mark('OUTB-101-L1','lesson',true) and unmark flips to false", () => {
  for (const done of [false, true]) {
    const calls = [];
    const tree = LS1MAIN({ mark: (...a) => calls.push(a), done });
    const btns = findButtons(tree);
    const target = btns.find((b) => JSON.stringify(b.props.children).includes(done ? "Click to unmark" : "Mark this lesson complete"));
    assert.ok(target, "button found (done=" + done + ")");
    target.props.onClick();
    assert.deepStrictEqual(calls[0], ["OUTB-101-L1", "lesson", !done]);
  }
});

// =====================================================================
// PART 2 — OUTB-102 (Batch D1 model)
// =====================================================================
T("L14 OUTB-102 data model complete: 5 outcomes (Bloom-labelled), 4 prereqs, 8 opdefs, 2 worked examples, 7 SOP steps, scenario 5 steps + takeaway", () => {
  assert.strictEqual(LS2DATA.outcomes.length, 5);
  for (const o of LS2DATA.outcomes) { assert.ok(o[0].length > 40); assert.ok(/Understand|Apply|Analyse|Evaluate/.test(o[1])); }
  assert.strictEqual(LS2DATA.prereq.length, 4);
  assert.strictEqual(LS2DATA.opdefs.length, 8);
  assert.strictEqual(LS2DATA.worked.length, 2);
  assert.strictEqual(LS2DATA.sop.length, 7);
  assert.strictEqual(LS2DATA.scenario.steps.length, 5);
  assert.ok(LS2DATA.scenario.takeaway.length > 20);
});
T("L15 OUTB-102 references R1-R3 complete with access dates; 4 claim->source mappings resolve", () => {
  assert.deepStrictEqual(LS2DATA.refs.map((r) => r.id), ["R1", "R2", "R3"]);
  for (const r of LS2DATA.refs) {
    assert.ok(r.cite.length > 40, r.id + " cite");
    assert.ok(r.used.length > 10, r.id + " used-for");
    assert.ok(/Accessed December 2026/.test(r.cite), r.id + " access date");
  }
  assert.strictEqual(LS2DATA.claims.length, 4);
  const ids = new Set(LS2DATA.refs.map((r) => r.id));
  for (const c of LS2DATA.claims) for (const m of c[1].split(/,\s*/)) assert.ok(ids.has(m), "mapping " + m);
});
T("L16 OUTB-102 knowledge checks: 5 questions, valid keys, both feedbacks, numeric key = 6", () => {
  assert.strictEqual(LS2DATA.questions.length, 5);
  const numeric = LS2DATA.questions.filter((q) => q.numeric !== undefined);
  assert.strictEqual(numeric.length, 1);
  assert.strictEqual(numeric[0].numeric, 6);
  for (let i = 0; i < 5; i++) {
    const q = LS2DATA.questions[i];
    assert.ok(q.t.length > 20, "stem Q" + (i + 1));
    if (q.numeric === undefined) { assert.ok(q.opts.length >= 3, "options Q" + (i + 1)); assert.ok(q.correct >= 0 && q.correct < q.opts.length, "key Q" + (i + 1)); }
    assert.ok(q.ok && q.ok.length > 40, "ok feedback Q" + (i + 1));
    assert.ok(q.no && q.no.length > 40, "no feedback Q" + (i + 1));
  }
});
T("L17 OUTB-102 arithmetic verified: platform ARs 30.0/10.0/22.0%, RR 3.0, RD 20pp, AR% 66.7%, CFR 3.3/4.0%; transfer 20.0/20.0%, RR 1.0, CFR 12.5%", () => {
  assert.strictEqual((45 / 150 * 100).toFixed(1), "30.0");
  assert.strictEqual((10 / 100 * 100).toFixed(1), "10.0");
  assert.strictEqual((55 / 250 * 100).toFixed(1), "22.0");
  assert.strictEqual((30 / 10).toFixed(1), "3.0");
  assert.strictEqual((30 - 10).toFixed(1), "20.0");
  assert.strictEqual(((3 - 1) / 3 * 100).toFixed(1), "66.7");
  assert.strictEqual((2 / 61 * 100).toFixed(1), "3.3");
  assert.strictEqual((2 / 50 * 100).toFixed(1), "4.0");
  assert.strictEqual((15 / 75 * 100).toFixed(1), "20.0");
  assert.strictEqual((9 / 45 * 100).toFixed(1), "20.0");
  assert.strictEqual((20 / 20).toFixed(1), "1.0");
  assert.strictEqual((3 / 24 * 100).toFixed(1), "12.5");
  const txt = JSON.stringify(LS2DATA);
  for (const s of ["45 \u00f7 150 = 30.0%", "10 \u00f7 100 = 10.0%", "55 \u00f7 250 = 22.0%", "30.0 \u00f7 10.0 = 3.0", "2 \u00f7 61 = 3.3%", "2 \u00f7 50 = 4.0%", "15 \u00f7 75 = 20.0%", "9 \u00f7 45 = 20.0%", "20.0 \u00f7 20.0 = 1.0", "3 \u00f7 24 = 12.5%"]) {
    assert.ok(txt.includes(s), "missing: " + s);
  }
});
T("L18 unknown-exposure rule present and enforced in text: separate reporting, never imputed, AR not computable", () => {
  const txt = JSON.stringify(LS2DATA);
  assert.ok(/Unknown exposure status/.test(txt), "opdef exists");
  assert.ok(/never imputed/.test(txt) || /never impute/.test(txt), "never imputed");
  assert.ok(/not computable/.test(txt), "AR not computable for agency staff");
  assert.ok(/biases the risk ratio toward the null|biased toward 1.0|pull the RR toward 1.0|biases the RR toward/.test(txt), "direction of bias taught");
});
T("L19 OUTB-102 interactions: all-correct -> '5 of 5'; wrong Q1 -> 'Not yet.'; numeric Q2: 6 correct, 4 wrong", () => {
  freshState();
  const qs = LS2DATA.questions;
  for (let qi = 0; qi < 5; qi++) {
    const card = interactEX(renderLS2EX, LS2DATA.questions, qi, qs[qi].numeric !== undefined ? qs[qi].numeric : qs[qi].correct);
    const fb = feedbackOf(card);
    assert.ok(fb && fb.props.className.includes("ok-soft"), "Q" + (qi + 1) + " correct feedback");
  }
  let tree = renderLS2EX();
  let score = tree.props.children.find((c) => c && c.key === "score");
  assert.ok(/5 of 5 checked \(5 attempted\)/.test(score.props.children), score.props.children);
  freshState();
  const wrong = interactEX(renderLS2EX, LS2DATA.questions, 0, 0);
  const fb = feedbackOf(wrong);
  assert.ok(fb && fb.props.className.includes("danger-soft"), "danger feedback");
  assert.ok(JSON.stringify(fb.props.children).includes("Not yet."), "Not yet. text");
  for (const attempt of ["4", "6"]) {
    freshState();
    const card = interactEX(renderLS2EX, LS2DATA.questions, 1, attempt);
    const expectOk = Number(attempt) === 6;
    assert.ok(expectOk ? feedbackOf(card).props.className.includes("ok-soft") : feedbackOf(card).props.className.includes("danger-soft"), "numeric attempt " + attempt);
  }
});
T("L20 OUTB-102 page renders 12 sections; completion button wires mark('OUTB-102-L1','lesson',...); Check buttons gated", () => {
  const tree = LS2MAIN({ mark: () => {}, done: false });
  const secs = tree.props.children;
  assert.strictEqual(secs.length, 12, "section count");
  freshState();
  const exTree = renderLS2EX();
  const cards = exTree.props.children.filter((c) => c && c.key && /^q\d$/.test(c.key));
  assert.strictEqual(cards.length, 5);
  for (const card of cards) {
    const btn = (card.props.children || []).find((c) => c && c.props && c.props.children === "Check answer");
    assert.strictEqual(btn.props.disabled, true, card.key);
  }
  const calls = [];
  const t2 = LS2MAIN({ mark: (...a) => calls.push(a), done: false });
  findButtons(t2).find((b) => JSON.stringify(b.props.children).includes("Mark this lesson complete")).props.onClick();
  assert.deepStrictEqual(calls[0], ["OUTB-102-L1", "lesson", true]);
  const calls2 = [];
  const t3 = LS2MAIN({ mark: (...a) => calls2.push(a), done: true });
  findButtons(t3).find((b) => JSON.stringify(b.props.children).includes("Click to unmark")).props.onClick();
  assert.deepStrictEqual(calls2[0], ["OUTB-102-L1", "lesson", false]);
});

// =====================================================================
// PART 3 — Rubric & Decision Engine (Batch B)
// =====================================================================
T("R1 rubric data: 2 instrument roles, 7-row mapping gate->C1-C6, weights 20/20/20/15/15/10 sum 100, 5 governance notes (incl. ECF adoption)", () => {
  assert.strictEqual(RUBDATA.roles.length, 2);
  assert.ok(/screening gate/i.test(RUBDATA.roles[0][1]));
  assert.ok(/scoring/i.test(RUBDATA.roles[1][1]));
  assert.strictEqual(RUBDATA.mapping.length, 7);
  const w = RUBDATA.mapping.slice(0, 6).map((r) => Number(r[2]));
  assert.deepStrictEqual(w, [20, 20, 20, 15, 15, 10]);
  assert.strictEqual(w.reduce((a, b) => a + b, 0), 100);
  assert.strictEqual(RUBDATA.governance.length, 5);
  assert.ok(/cut score = null/.test(RUBDATA.governance[1]));
  assert.ok(/Adopted standard: the EPIACADEMY Competency Assessment Framework \(ECF\) 1\.0/.test(RUBDATA.governance[4]), "ECF adoption note present");
  assert.ok(/cut score remains null/.test(RUBDATA.governance[4]));
});
const CRIT = ["Case Definition", "Data Cleaning & Verification", "Interpretation & Reasoning", "Decision & Communication", "Calculations & Denominators", "Documentation, Provenance & Ethics"];
function rubInput(tree, rater, i) {
  let found = null;
  walk(tree, (n) => { if (n.type === "el" && n.props && n.props["aria-label"] === "Rater " + rater + " C" + (i + 1) + " \u2014 " + CRIT[i]) found = n; });
  assert.ok(found, "input not found: Rater " + rater + " C" + (i + 1));
  return found;
}
function fillRUB(scores1, scores2) {
  freshState();
  let tree = renderRUB();
  scores1.forEach((v, i) => {
    rubInput(tree, 1, i).props.onChange({ target: { value: String(v) } });
    tree = renderRUB();
  });
  scores2.forEach((v, i) => {
    rubInput(tree, 2, i).props.onChange({ target: { value: String(v) } });
    tree = renderRUB();
  });
  return tree;
}
function collectText(node, out) {
  if (node == null) return;
  if (typeof node === "string" || typeof node === "number") { out.push(String(node)); return; }
  if (typeof node !== "object" || !node.props) return;
  const ch = node.props.children;
  if (Array.isArray(ch)) ch.forEach((c) => collectText(c, out));
  else collectText(ch, out);
}
function rubText(tree) {
  const parts = [];
  collectText(tree, parts);
  return parts.join(" | ");
}
T("R2 engine math: all 3s -> composites 3.00/5.00, agreement within limit, no C6 flag, governance line present", () => {
  const tree = fillRUB([3, 3, 3, 3, 3, 3], [3, 3, 3, 3, 3, 3]);
  const txt = rubText(tree);
  assert.ok(txt.includes("3.00 / 5.00"), txt);
  assert.ok(/Weighted composite/.test(txt));
  assert.ok(/Within limit \u2014 maximum per-criterion difference 0/.test(txt), txt);
  assert.ok(/Passed \u2014 no non-compensatory fail flag/.test(txt), txt);
  assert.ok(/no approved cut score in this build/.test(txt), "governance line");
  const verdict = tree.props.children.find((c) => c && c.props && typeof c.props.className === "string" && c.props.className.includes("ok-soft"));
  assert.ok(verdict, "verdict box uses ok-soft");
});
T("R3 composite formula: (4,4,4,4,4,5)=4.10 vs all 4s=4.00; max diff 1 -> no adjudication", () => {
  const tree = fillRUB([4, 4, 4, 4, 4, 5], [4, 4, 4, 4, 4, 4]);
  const txt = rubText(tree);
  assert.ok(txt.includes("4.10 / 5.00"), txt);
  assert.ok(txt.includes("4.00 / 5.00"), txt);
  assert.ok(/Within limit/.test(txt), txt);
  assert.ok(!/Adjudication required/.test(txt), "no adjudication flag");
});
T("R4 divergence rule: diff 2 on C1 -> adjudication required, third rater", () => {
  const tree = fillRUB([5, 5, 5, 5, 5, 5], [3, 5, 5, 5, 5, 5]);
  const txt = rubText(tree);
  assert.ok(/Adjudication required/.test(txt), txt);
  assert.ok(/exceeds the limit of 1/.test(txt), txt);
  const verdict = tree.props.children.find((c) => c && c.props && typeof c.props.className === "string" && c.props.className.includes("accent-soft"));
  assert.ok(verdict, "adjudication state uses accent-soft (danger-soft reserved for C6 fail)");
});
T("R5 C6 non-compensatory: C6=2 by one rater -> fail flag blocks Competent; C6=3 -> no flag", () => {
  const fail = fillRUB([5, 5, 5, 5, 5, 2], [5, 5, 5, 5, 5, 5]);
  const ftxt = rubText(fail);
  assert.ok(/NON-COMPENSATORY FAIL FLAG/.test(ftxt), ftxt);
  assert.ok(/Competent is blocked regardless of composites/.test(ftxt), ftxt);
  const pass = fillRUB([5, 5, 5, 5, 5, 3], [5, 5, 5, 5, 5, 5]);
  assert.ok(/Passed \u2014 no non-compensatory fail flag/.test(rubText(pass)), rubText(pass));
});
T("R6 clamping + incomplete state + governance: out-of-range scores clamp to 1..5 (all 9s -> 5.00, all 0s -> 1.00); empty -> 'Enter all 12 scores'; RUBMAIN page renders", () => {
  freshState();
  let tree = renderRUB();
  assert.ok(/Enter all 12 scores/.test(rubText(tree)), "incomplete message");
  tree = fillRUB([9, 9, 9, 9, 9, 9], [0, 0, 0, 0, 0, 0]);
  const txt = rubText(tree);
  assert.ok(txt.includes("5.00 / 5.00"), "all 9s clamped to 5: " + txt.slice(0, 200));
  assert.ok(txt.includes("1.00 / 5.00"), "all 0s clamped to 1: " + txt.slice(0, 200));
  assert.ok(/no approved cut score in this build/.test(rubText(tree)), "governance line always present");
  const rubPage = RUBMAIN({});
  const pageTxt = JSON.stringify(rubPage);
  assert.ok(pageTxt.includes("two instruments"), "rubric page renders");
  assert.ok(pageTxt.includes("Documentation & Provenance"), "mapping table rendered");
});

// =====================================================================
// PART 4 — persistence through the ACTUAL shim (both lessons)
// =====================================================================
const shimCode = fs.readFileSync("edited_shim_v6.js", "utf8");
function makeEnv({ stored = null } = {}) {
  const mem = new Map();
  if (stored) mem.set("epiacademy.v1", JSON.stringify(stored));
  const localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
    _dump: () => Object.fromEntries(mem),
  };
  const nativeFetch = async () => { throw new TypeError("Failed to fetch"); };
  const documentMock = { readyState: "complete", body: null, addEventListener() {}, createElement(tag) { return { tag, style: {}, children: [], appendChild(c) { this.children.push(c); }, remove() {}, setAttribute() {}, addEventListener(ev, fn) { this["on" + ev] = fn; }, click() {} }; } };
  const sb = {
    window: {}, localStorage, Response, AbortController, setTimeout, clearTimeout, Date, Math, JSON, console,
    alert: (m) => { sb.window.__lastAlert = m; }, location: { reload: () => { sb.window.__reloaded = true; } },
    URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} }, Blob,
    FileReader: class { readAsText() { if (this.onload) this.onload(); } },
  };
  sb.window.fetch = nativeFetch;
  sb.window.localStorage = localStorage;
  sb.document = documentMock;
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(shimCode, sb, { timeout: 5000 });
  return { sb, localStorage, fetch: sb.window.fetch };
}
const j = (r) => r.json();

await TA("L12 offline: lesson completion saved via platform API and restored after simulated reload", async () => {
  const env1 = makeEnv({});
  let r = await env1.fetch("/api/listProgress");
  assert.deepEqual(await j(r), []);
  r = await env1.fetch("/api/setProgress", { method: "POST", body: JSON.stringify({ itemId: "OUTB-101-L1", kind: "lesson", done: true }) });
  assert.deepEqual(await j(r), { itemId: "OUTB-101-L1", kind: "lesson", done: true });
  const saved = env1.localStorage.getItem("epiacademy.v1");
  assert.ok(saved && saved.includes("OUTB-101-L1"), "written to local store");
  const env2 = makeEnv({});
  env2.localStorage.setItem("epiacademy.v1", saved);
  const list = await j(await env2.fetch("/api/listProgress"));
  assert.deepEqual(list, [{ itemId: "OUTB-101-L1", kind: "lesson", done: true }]);
});
await TA("L21 OUTB-102 completion persists and coexists with OUTB-101 + path items", async () => {
  const env = makeEnv({});
  for (const it of [
    { itemId: "T9-101-L1", kind: "lesson", done: true },
    { itemId: "T9-101-LAB1", kind: "lab", done: true },
    { itemId: "OUTB-101-L1", kind: "lesson", done: true },
    { itemId: "OUTB-102-L1", kind: "lesson", done: true },
  ]) {
    await env.fetch("/api/setProgress", { method: "POST", body: JSON.stringify(it) });
  }
  const list = await j(await env.fetch("/api/listProgress"));
  assert.strictEqual(list.length, 4, "all four items persisted");
  assert.ok(list.find((x) => x.itemId === "OUTB-101-L1" && x.done === true));
  assert.ok(list.find((x) => x.itemId === "OUTB-102-L1" && x.done === true));
  const env2 = makeEnv({});
  env2.localStorage.setItem("epiacademy.v1", env.localStorage.getItem("epiacademy.v1"));
  const restored = await j(await env2.fetch("/api/listProgress"));
  assert.strictEqual(restored.length, 4, "restored after simulated reload");
});

console.log(`\n${passed} of ${passed + failed} learner tests passed${failed ? " (WITH FAILURES)" : ""}`);
process.exit(failed ? 1 : 0);
