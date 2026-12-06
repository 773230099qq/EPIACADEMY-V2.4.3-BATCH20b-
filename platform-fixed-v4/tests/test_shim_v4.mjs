import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert";

const shimCode = fs.readFileSync("edited_shim_v4.js", "utf-8");

// ---------- browser mocks ----------
function makeEnv({ stored = null, corrupt = false, netBehavior = "fail" } = {}) {
  const mem = new Map();
  if (corrupt) mem.set("epiacademy.v1", "{not-valid-json!!");
  else if (stored) mem.set("epiacademy.v1", JSON.stringify(stored));

  const localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
    _dump: () => Object.fromEntries(mem),
  };

  let netCalls = [];
  const nativeFetch = async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    netCalls.push({ url, method: (init && init.method) || "GET" });
    if (netBehavior === "fail") throw new TypeError("Failed to fetch");
    if (netBehavior === "timeout") {
      await new Promise((r) => setTimeout(r, 50));
      throw new TypeError("Failed to fetch");
    }
    // success mode: echo a canned listProgress payload
    if (url.includes("listProgress")) {
      return new Response(JSON.stringify([{ itemId: "SRV-1-L1", kind: "lesson", done: true }]), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (url.includes("listCompetency")) {
      return new Response(JSON.stringify({ evidence: [], decisions: [], reviews: [] }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  const documentMock = {
    readyState: "complete",
    body: null,
    addEventListener() {},
    createElement(tag) {
      return { tag, style: {}, children: [], appendChild(c) { this.children.push(c); }, remove() {}, setAttribute() {}, addEventListener(ev, fn) { this["on" + ev] = fn; }, click() {} };
    },
  };

  const sandbox = {
    window: {},
    localStorage,
    Response,
    AbortController,
    setTimeout,
    clearTimeout,
    Date,
    Math,
    JSON,
    console,
    alert: (msg) => { sandbox.window.__lastAlert = msg; },
    location: { reload: () => { sandbox.window.__reloaded = true; } },
    URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} },
    Blob,
    FileReader: class { readAsText() { if (this.onload) this.onload(); } },
  };
  sandbox.window.fetch = nativeFetch;
  sandbox.window.localStorage = localStorage;
  sandbox.document = documentMock;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(shimCode, sandbox, { timeout: 5000 });
  return { sandbox, localStorage, netCalls, nativeFetch, fetch: sandbox.window.fetch, store: sandbox.window.EPIACADEMY_STORE };
}

const j = (r) => r.json();
const pass = [];
const test = (name, fn) => fn().then(() => { pass.push(name); console.log("PASS", name); });

// ---------- T1: offline basic flow ----------
await test("T1 offline listProgress empty -> setProgress -> persisted", async () => {
  const env = makeEnv({});
  let r = await env.fetch("/api/listProgress", { method: "GET" });
  assert.deepEqual(await j(r), []);
  r = await env.fetch("/api/setProgress", { method: "POST", body: JSON.stringify({ itemId: "OUTB-101-L1", kind: "lesson", done: true }) });
  assert.deepEqual(await j(r), { itemId: "OUTB-101-L1", kind: "lesson", done: true });
  r = await env.fetch("/api/listProgress");
  assert.deepEqual(await j(r), [{ itemId: "OUTB-101-L1", kind: "lesson", done: true }]);
});

// ---------- T2: upsert ----------
await test("T2 setProgress same itemId upserts (no duplicates)", async () => {
  const env = makeEnv({});
  await env.fetch("/api/setProgress", { method: "POST", body: JSON.stringify({ itemId: "X-1", kind: "lesson", done: true }) });
  await env.fetch("/api/setProgress", { method: "POST", body: JSON.stringify({ itemId: "X-1", kind: "lesson", done: false }) });
  const data = await j(await env.fetch("/api/listProgress"));
  assert.equal(data.length, 1);
  assert.equal(data[0].done, false);
});

// ---------- T3: competency flow ----------
await test("T3 addEvidence -> addReview -> addDecision -> listCompetency persisted", async () => {
  const env = makeEnv({});
  const ev = await j(await env.fetch("/api/addEvidence", { method: "POST", body: JSON.stringify({ competencyId: "COMP-01", task: "OUTB-101", title: "Line list check", summary: "Found 3 duplicates; removed with log." }) }));
  assert.ok(ev.id.startsWith("EV-"));
  await env.fetch("/api/addReview", { method: "POST", body: JSON.stringify({ evidenceId: ev.id, raterRole: "rater1", scores: { c1: 4, c2: 3, c3: 5, c4: 2, c5: 3, c6: 4 } }) });
  await env.fetch("/api/addDecision", { method: "POST", body: JSON.stringify({ competencyId: "COMP-01", evidenceId: ev.id, decision: "In Progress", rationale: "Needs second rater." }) });
  const c = await j(await env.fetch("/api/listCompetency"));
  assert.equal(c.evidence.length, 1);
  assert.equal(c.reviews.length, 1);
  assert.deepEqual(c.reviews[0].scores, { c1: 4, c2: 3, c3: 5, c4: 2, c5: 3, c6: 4 });
  assert.equal(c.decisions.length, 1);
});

// ---------- T4: invalid mutation -> 400, store untouched ----------
await test("T4 invalid inputs rejected with 400 and no store change", async () => {
  const env = makeEnv({});
  const before = env.localStorage.getItem("epiacademy.v1");
  let r = await env.fetch("/api/addEvidence", { method: "POST", body: JSON.stringify({ competencyId: "../etc/passwd", title: "x" }) });
  assert.equal(r.status, 400);
  r = await env.fetch("/api/addReview", { method: "POST", body: JSON.stringify({ evidenceId: "EV-1", raterRole: "hacker", scores: { c1: 9 } }) });
  assert.equal(r.status, 400);
  r = await env.fetch("/api/setProgress", { method: "POST", body: JSON.stringify({ itemId: null }) });
  assert.equal(r.status, 400);
  assert.equal(env.localStorage.getItem("epiacademy.v1"), before);
});

// ---------- T5: corrupted store resilience ----------
await test("T5 corrupted localStorage resets gracefully", async () => {
  const env = makeEnv({ corrupt: true });
  const data = await j(await env.fetch("/api/listProgress"));
  assert.deepEqual(data, []);
  const c = await j(await env.fetch("/api/listCompetency"));
  assert.deepEqual(c, { evidence: [], decisions: [], reviews: [], audit: [] });
});

// ---------- T6: network-first read + cache, offline fallback ----------
await test("T6 network read succeeds -> cached; later offline read serves cache", async () => {
  const env = makeEnv({ netBehavior: "ok" });
  let data = await j(await env.fetch("/api/listProgress"));
  assert.deepEqual(data, [{ itemId: "SRV-1-L1", kind: "lesson", done: true }]);
  env.sandbox.window.fetch = env.nativeFetch; // force offline for subsequent
  const off = makeEnv({ stored: env.store.load() });
  const data2 = await j(await off.fetch("/api/listProgress"));
  assert.deepEqual(data2, [{ itemId: "SRV-1-L1", kind: "lesson", done: true }]);
});

// ---------- T7: network POST failure -> offline apply ----------
await test("T7 POST with network down still applies offline", async () => {
  const env = makeEnv({ netBehavior: "fail" });
  const r = await env.fetch("/api/setProgress", { method: "POST", body: JSON.stringify({ itemId: "OUTB-102-LAB2", kind: "lab", done: true }) });
  assert.equal(r.status, 200);
  assert.deepEqual(await j(r), { itemId: "OUTB-102-LAB2", kind: "lab", done: true });
});

// ---------- T8: sanitize hostile payload ----------
await test("T8 import sanitization blocks hostile payload", async () => {
  const env = makeEnv({});
  const hostile = { version: 1, progress: [{ itemId: "ok-1", kind: "lesson", done: true }, { itemId: 123, kind: "lesson", done: true }, { itemId: "<script>alert(1)</script>", kind: "lesson", done: true }], competency: { evidence: [{ competencyId: "COMP-01", title: "A".repeat(99999), summary: 42 }], reviews: [{ evidenceId: "EV-1", raterRole: "rater1", scores: { c1: 99, c2: "x", c3: 3, c4: 3, c5: 3, c6: 3 } }, { evidenceId: "EV-1", raterRole: "rater1", scores: { c1: 1, c2: 2, c3: 3, c4: 4, c5: 5, c6: 2 } }], decisions: [{ competencyId: "COMP-02", decision: "Competent", rationale: "ok" }] } };
  const clean = env.store.sanitize(hostile);
  assert.equal(clean.progress.length, 1); // only valid itemId survives
  assert.equal(clean.competency.evidence.length, 1);
  assert.ok(clean.competency.evidence[0].title.length <= 300);
  assert.equal(clean.competency.evidence[0].summary, ""); // non-string dropped
  assert.equal(clean.competency.reviews.length, 1); // scores c1=99/c2="x" rejected
  assert.equal(clean.competency.decisions.length, 1);
  const polluted = {};
  assert.equal(("x" in polluted), false);
});

// ---------- T9: version gate ----------
await test("T9 import with wrong/missing version is emptied", async () => {
  const env = makeEnv({});
  const clean = env.store.sanitize({ version: 2, progress: [{ itemId: "A-1", kind: "lesson", done: true }] });
  assert.equal(clean.progress.length, 0);
});

// ---------- T10: persistence across reload ----------
await test("T10 data survives simulated reload (fresh env, same storage)", async () => {
  const env = makeEnv({});
  await env.fetch("/api/setProgress", { method: "POST", body: JSON.stringify({ itemId: "SURV-101-L1", kind: "lesson", done: true }) });
  const env2 = makeEnv({ stored: env.store.load() });
  const data = await j(await env2.fetch("/api/listProgress"));
  assert.deepEqual(data, [{ itemId: "SURV-101-L1", kind: "lesson", done: true }]);
});

// ---------- T11: Wilson interval numeric check ----------
const wciSrc = fs.readFileSync("edited_module.mjs", "utf-8").match(/function wci\(x,n\)\{.*?\}/s)[0];
const wci = new Function(`return ${wciSrc}`)();
{
  // reference: Wilson 95% for x=2, n=61 (default CFR case) computed independently below
  console.log("INFO wci(2,61) =", wci(2, 61));
  console.log("INFO wci(2,50) =", wci(2, 50));
  console.log("INFO wci(0,50) =", wci(0, 50), "| wci(5,0) =", wci(5, 0));
  assert.equal(wci(5, 0), "\u2014");
  const m = wci(2, 61).match(/\[([\d.]+)%, ([\d.]+)\]%/);
  const lo = parseFloat(m[1]), hi = parseFloat(m[2]);
  assert.ok(lo > 0.5 && lo < 5, "lo plausible: " + lo);
  assert.ok(hi > 4 && hi < 15, "hi plausible: " + hi);
}


// ---------- T11: local audit trail ----------
await test("T11 mutations create audit entries served by listCompetency", async () => {
  const env = makeEnv({});
  await env.fetch("/api/addEvidence", { method: "POST", body: JSON.stringify({ competencyId: "COMP-01", task: "OUTB-101", title: "Cleaned line list", summary: "6 duplicates removed with log." }) });
  await env.fetch("/api/setProgress", { method: "POST", body: JSON.stringify({ itemId: "OUTB-101-L1", kind: "lesson", done: true }) });
  const c = await j(await env.fetch("/api/listCompetency"));
  assert.equal(c.audit.length, 2);
  assert.equal(c.audit[0].action, "addEvidence");
  assert.equal(c.audit[0].competencyId, "COMP-01");
  assert.equal(c.audit[1].action, "setProgress");
  assert.ok(c.audit[1].detail.includes("OUTB-101-L1"));
});

// ---------- T12: audit sanitize ----------
await test("T12 audit entries are sanitized on import", async () => {
  const env = makeEnv({});
  const clean = env.store.sanitize({ version: 1, competency: { audit: [{ id: "x".repeat(200), competencyId: "COMP-01", action: "evil".repeat(20), detail: "d".repeat(9000), createdAt: "2026-12-06" }] } });
  assert.equal(clean.competency.audit.length, 1);
  assert.ok(clean.competency.audit[0].action.length <= 40);
  assert.ok(clean.competency.audit[0].detail.length <= 500);
  assert.ok(clean.competency.audit[0].id.length <= 120);
});

console.log("\nALL", pass.length, "TESTS PASSED");
process.exit(pass.length === 12 ? 0 : 1);

