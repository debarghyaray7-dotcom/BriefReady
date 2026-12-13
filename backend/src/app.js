"use strict";

const express = require("express");
const cors = require("cors");
const { analyze, InputError, MAX_CHARS } = require("./engine/analyze");
const samples = require("./engine/samples");

function rateLimiter({ windowMs = 60_000, max = 30 } = {}) {
  const hits = new Map();
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [ip, h] of hits) if (h.reset <= now) hits.delete(ip);
  }, windowMs);
  timer.unref();
  return (req, res, next) => {
    const now = Date.now();
    const h = hits.get(req.ip) || { count: 0, reset: now + windowMs };
    if (h.reset <= now) { h.count = 0; h.reset = now + windowMs; }
    h.count += 1;
    hits.set(req.ip, h);
    if (h.count > max) {
      res.set("Retry-After", String(Math.ceil((h.reset - now) / 1000)));
      return res.status(429).json({ error: "Too many requests. Please wait a moment." });
    }
    next();
  };
}

function createApp({ rateLimit = { windowMs: 60_000, max: 30 } } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  const origins = (process.env.CORS_ORIGIN || "*").split(",").map((s) => s.trim());
  app.use(cors({ origin: origins.includes("*") ? true : origins, methods: ["GET", "POST"] }));
  app.use((req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use(express.json({ limit: "20kb" }));

  app.get("/health", (req, res) => res.json({ status: "ok", engine: "rule-based", maxChars: MAX_CHARS }));
  app.get("/samples", (req, res) => res.json({ samples }));

  // Request text is processed in memory and is never logged or stored.
  app.post("/analyze", rateLimiter(rateLimit), (req, res, next) => {
    try {
      const body = req.body;
      res.json(analyze(body && body.text));
    } catch (e) {
      next(e);
    }
  });

  app.use((req, res) => res.status(404).json({ error: "Not found." }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof InputError) return res.status(400).json({ error: err.message });
    if (err && err.type === "entity.too.large") return res.status(413).json({ error: "Request body too large." });
    if (err && err.type === "entity.parse.failed") return res.status(400).json({ error: "Body must be valid JSON." });
    console.error("Unexpected error:", err && err.message); // message only, never the request text
    res.status(500).json({ error: "Something went wrong analysing the request." });
  });

  return app;
}

module.exports = { createApp };
