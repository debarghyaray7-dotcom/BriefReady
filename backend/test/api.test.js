"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");

let server, base;
test.before(async () => {
  server = createApp({ rateLimit: { windowMs: 60_000, max: 1000 } }).listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

const post = (body, raw) =>
  fetch(`${base}/analyze`, { method: "POST", headers: { "content-type": "application/json" }, body: raw ?? JSON.stringify(body) });

test("GET /health", async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, "ok");
});

test("GET /samples returns sample requests", async () => {
  const j = await (await fetch(`${base}/samples`)).json();
  assert.ok(j.samples.length >= 10);
});

test("POST /analyze returns a full review", async () => {
  const res = await post({ text: "Build a modern website quickly" });
  assert.equal(res.status, 200);
  const j = await res.json();
  assert.equal(j.original, "Build a modern website quickly");
  assert.ok(j.findings.length > 0 && j.questions.length > 0 && j.brief.markdown.includes("To be confirmed"));
});

test("validation errors are 400 with a message", async () => {
  for (const body of [{}, { text: "" }, { text: 5 }, { text: "x".repeat(5001) }]) {
    const res = await post(body);
    assert.equal(res.status, 400);
    assert.ok((await res.json()).error);
  }
  assert.equal((await post(null, "{not json")).status, 400);
});

test("oversized body is rejected", async () => {
  assert.equal((await post({ text: "x".repeat(30_000) })).status, 413);
});

test("unknown route is 404 JSON", async () => {
  const res = await fetch(`${base}/nope`);
  assert.equal(res.status, 404);
  assert.ok((await res.json()).error);
});

test("rate limit returns 429", async () => {
  const s = createApp({ rateLimit: { windowMs: 60_000, max: 2 } }).listen(0);
  await new Promise((r) => s.once("listening", r));
  const url = `http://127.0.0.1:${s.address().port}/analyze`;
  const go = () => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: "hi" }) });
  assert.equal((await go()).status, 200);
  assert.equal((await go()).status, 200);
  assert.equal((await go()).status, 429);
  s.close();
});
