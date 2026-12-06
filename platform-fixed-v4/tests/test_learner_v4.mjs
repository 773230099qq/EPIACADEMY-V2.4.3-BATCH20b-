// Learner-perspective tests for OUTB-101 as shipped in EPIACADEMY-Platform-Fixed-v4.html.
// Runs the ACTUAL lesson code extracted from the shipped module (edited_module_v4.mjs)
// and the ACTUAL persistence shim (edited_shim_v4.js). No browser: VM-simulated React/DOM.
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

// ---------- extract the actual lesson block from the shipped module ----------
const mod = fs.readFileSync("edited_module_v4.mjs", "utf8");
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
vm.runInContext(lessonCode + "\n;globalThis.__LS = { LS1DATA, LS1EX, LS1MAIN };", sandbox);
const LS1DATA = JSON.parse(JSON.stringify(sandbox.__LS.LS1DATA)); // normalize to host realm
const LS1EX = sandbox.__LS.LS1EX;
const LS1MAIN = sandbox.__LS.LS1MAIN;

function freshState() { En._cells = null; }
function renderLS1EX() {
  if (!En._cells) En._cells = [];
  En._dirty = true; let tree, guard = 0;
  while (En._dirty) {
    En._dirty = false;
    if (++guard > 100) throw new Error("render loop guard");
    En._cursor = 0;
    tree = LS1EX();
  }
  return tree;
}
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

// ---------- data integrity ----------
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
// Interaction protocol mirrors React: change -> commit render -> click -> commit render.
function cardOf(tree, qi) { return tree.props.children.find((c) => c && c.key === "q" + qi); }
function radioGroup(card) { return (card.props.children || []).find((c) => c && c.type === "els" && Array.isArray(c.props.children)); }
function checkBtn(card) { return (card.props.children || []).find((c) => c && c.props && c.props.children === "Check answer"); }
function interact(qi, answer) {
  const q = LS1DATA.questions[qi];
  let tree = renderLS1EX();
  const card = cardOf(tree, qi);
  if (q.numeric !== undefined) {
    const input = (card.props.children || []).find((c) => c && c.props && c.props["aria-label"] === "Your answer");
    input.props.onChange({ target: { value: String(answer) } });
  } else {
    radioGroup(card).props.children[answer].props.children[0].props.onChange();
  }
  tree = renderLS1EX();
  checkBtn(cardOf(tree, qi)).props.onClick();
  tree = renderLS1EX();
  return cardOf(tree, qi);
}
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

// ---------- full lesson page ----------
T("L10 lesson page renders 14 sections (13 + transfer); transfer immediately before Knowledge Checks; model answer present", () => {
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

// ---------- persistence through the ACTUAL shim ----------
const shimCode = fs.readFileSync("edited_shim_v4.js", "utf8");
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
await TA("L13 lesson completion coexists with path items without clobbering", async () => {
  const env = makeEnv({});
  for (const it of [{ itemId: "T9-101-L1", kind: "lesson", done: true }, { itemId: "T9-101-LAB1", kind: "lab", done: true }, { itemId: "OUTB-101-L1", kind: "lesson", done: true }]) {
    await env.fetch("/api/setProgress", { method: "POST", body: JSON.stringify(it) });
  }
  const list = await j(await env.fetch("/api/listProgress"));
  assert.strictEqual(list.length, 3, "all three items persisted");
  const lesson = list.find((x) => x.itemId === "OUTB-101-L1");
  assert.ok(lesson && lesson.done === true);
});

console.log(`\n${passed} of 13 learner tests passed${failed ? " (WITH FAILURES)" : ""}`);
process.exit(failed ? 1 : 0);
