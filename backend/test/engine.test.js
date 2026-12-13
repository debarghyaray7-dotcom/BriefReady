"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { analyze, verifyFindings, InputError } = require("../src/engine/analyze");
const { splitClauses } = require("../src/engine/splitter");
const samples = require("../src/engine/samples");

const by = (r, label, category) => r.findings.filter((f) => f.label === label && (!category || f.category === category));
const quotes = (list) => list.map((f) => f.quote.toLowerCase());

test("splitter keeps exact offsets", () => {
  const text = "  Build a site.  Need it fast!\nThanks; bye";
  for (const c of splitClauses(text)) assert.equal(text.slice(c.start, c.end), c.text);
  assert.equal(splitClauses(text).length, 4);
});

test("problem-statement example: vague terms are Unclear, not guessed", () => {
  const r = analyze("Build a modern website quickly");
  assert.deepEqual(quotes(by(r, "unclear", "vague")).sort(), ["modern", "quickly"]);
  assert.deepEqual(quotes(by(r, "confirmed", "deliverable")), ["website"]);
  assert.equal(by(r, "confirmed", "deadline").length, 0);
  const deadline = r.brief.fields.find((f) => f.key === "deadline");
  assert.equal(deadline.status, "to_confirm");
  assert.equal(deadline.value, null);
  assert.match(r.brief.markdown, /Deadline:\*\* To be confirmed/);
  // pages, features, budget etc. must be Missing
  const missing = by(r, "missing").map((f) => f.category);
  for (const k of ["scope", "features", "budget", "done", "content"]) assert.ok(missing.includes(k), `expected missing ${k}`);
  // the time question comes first among High priority and references "quickly"
  assert.equal(r.questions[0].priority, "High");
  assert.ok(r.questions.some((q) => q.key === "deadline" && /quickly/.test(q.text)));
});

test("explicit details become Confirmed with exact quotes", () => {
  const r = analyze(samples.find((s) => s.id === "detailed").text);
  assert.deepEqual(quotes(by(r, "confirmed", "pages")), ["5 page"]);
  assert.ok(quotes(by(r, "confirmed", "deadline")).includes("15 january 2027"));
  assert.ok(quotes(by(r, "confirmed", "budget")).some((q) => q.includes("20,000")));
  assert.ok(quotes(by(r, "confirmed", "constraint")).includes("in react"));
  assert.ok(quotes(by(r, "confirmed", "features")).includes("contact form"));
  assert.ok(by(r, "confirmed", "responsibility").some((f) => /send the photos/.test(f.quote)));
  assert.ok(by(r, "confirmed", "revisions").length >= 1);
  assert.equal(r.brief.fields.find((f) => f.key === "budget").status, "confirmed");
  assert.equal(r.brief.fields.find((f) => f.key === "content").status, "confirmed");
});

test("nothing is invented from a request with no details", () => {
  const r = analyze("hello");
  assert.equal(by(r, "confirmed").length, 0);
  assert.ok(r.brief.fields.every((f) => f.status === "to_confirm" && f.value === null));
  assert.ok(r.questions.length > 0);
});

test("relative dates stay Unclear, not Confirmed", () => {
  const r = analyze("Need a poster for my cafe by tomorrow");
  assert.equal(by(r, "confirmed", "deadline").length, 0);
  assert.ok(quotes(by(r, "unclear", "deadline")).includes("tomorrow"));
});

test("'may' the verb is not read as a month", () => {
  const r = analyze("It may be a website, I am not sure");
  assert.equal(by(r, "confirmed", "deadline").length, 0);
});

test("questions are capped, prioritised and merged by topic", () => {
  const r = analyze("We want a simple app like Uber. It should be fast, quick and urgent, ASAP.");
  assert.ok(r.questions.length <= 8);
  assert.equal(r.questions.filter((q) => q.key === "deadline").length, 1);
  const ranks = { High: 0, Medium: 1, Low: 2 };
  for (let i = 1; i < r.questions.length; i++) assert.ok(ranks[r.questions[i - 1].priority] <= ranks[r.questions[i].priority]);
  assert.match(r.clientMessage, /^Hi, thanks/);
});

test("verifyFindings rejects anything that is not a literal slice", () => {
  const text = "Build a website";
  const good = { label: "confirmed", quote: "website", start: 8, end: 15 };
  const badOffset = { label: "confirmed", quote: "website", start: 0, end: 7 };
  const badQuote = { label: "unclear", quote: "invented", start: 0, end: 8 };
  const missingWithQuote = { label: "missing", quote: "x", start: null, end: null };
  const { ok, dropped } = verifyFindings(text, [good, badOffset, badQuote, missingWithQuote]);
  assert.deepEqual(ok, [good]);
  assert.equal(dropped.length, 3);
});

test("input validation", () => {
  assert.throws(() => analyze(""), InputError);
  assert.throws(() => analyze("   "), InputError);
  assert.throws(() => analyze(42), InputError);
  assert.throws(() => analyze("x".repeat(5001)), InputError);
});

test("handles awkward text without throwing", () => {
  for (const t of ["<script>alert(1)</script> build a website", "ही वेबसाइट बनाओ", "????", "a\n\n\nb", "🙂 need app asap"]) {
    const r = analyze(t);
    assert.equal(r.meta.droppedUnverified, 0);
  }
});

// Invariants that must hold for every sample request.
for (const s of samples) {
  test(`invariants hold: ${s.id}`, () => {
    const r = analyze(s.text);
    assert.equal(r.meta.droppedUnverified, 0, "a detector produced an unverifiable finding");
    const ids = new Set();
    for (const f of r.findings) {
      assert.ok(!ids.has(f.id), "duplicate id");
      ids.add(f.id);
      if (f.label === "missing") {
        assert.equal(f.quote, null);
      } else {
        assert.equal(r.original.slice(f.start, f.end), f.quote, "quote must be a literal slice");
        assert.ok(f.clauseIndex >= 0 && f.clauseIndex < r.clauses.length);
      }
    }
    for (const fd of r.brief.fields) {
      if (fd.status === "to_confirm") assert.equal(fd.value, null);
      else for (const src of fd.sources) assert.equal(r.original.slice(src.start, src.end), src.quote);
    }
    // every Confirmed brief value is built from quotes found in the request
    for (const fd of r.brief.fields.filter((x) => x.status === "confirmed"))
      for (const part of fd.value.split("; ")) assert.ok(r.original.includes(part), `"${part}" not in request`);
    assert.ok(r.questions.length <= 8);
    const c = r.meta.counts;
    assert.equal(c.confirmed + c.unclear + c.missing, r.findings.length);
  });
}

test("budget written as '8000 rs' and Hinglish urgency are caught", () => {
  const r = analyze("bhai ek website bana do, jaldi chahiye, budget 8000 rs.");
  assert.ok(quotes(by(r, "confirmed", "budget")).includes("8000 rs"));
  assert.ok(quotes(by(r, "unclear", "vague")).includes("jaldi"));
});

test("'budget is low' is Unclear and produces a budget question, not a missing one", () => {
  const r = analyze("Need a simple app. Budget is low.");
  assert.ok(quotes(by(r, "unclear", "vague")).includes("budget is low"));
  assert.equal(by(r, "missing", "budget").length, 0);
  assert.ok(r.questions.some((q) => q.key === "budget"));
});
