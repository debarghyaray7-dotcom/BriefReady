"use strict";

const { splitClauses, clauseIndexAt } = require("./splitter");
const D = require("./detectors");
const { buildQuestions, buildClientMessage } = require("./questions");
const { buildBrief } = require("./brief");

const MAX_CHARS = 5000;
const VERSION = "1.0.0";

const DIGITAL = /web|app|landing|store|e-?commerce|portal|dashboard|chatbot|api|backend|plugin|extension|software|game|crm|erp|bot|script|prototype/i;

class InputError extends Error {}

function validateInput(text) {
  if (typeof text !== "string") throw new InputError("`text` must be a string.");
  if (!text.trim()) throw new InputError("`text` is empty. Paste a project request.");
  if (text.length > MAX_CHARS) throw new InputError(`\`text\` is too long (max ${MAX_CHARS} characters).`);
}

// THE guarantee: every Confirmed or Unclear finding must be a literal slice of the request.
// Anything that fails is dropped, never shown.
function verifyFindings(text, findings) {
  const ok = [];
  const dropped = [];
  for (const f of findings) {
    if (f.label === "missing") {
      if (f.quote !== null) dropped.push(f);
      else ok.push(f);
      continue;
    }
    const valid =
      typeof f.quote === "string" && Number.isInteger(f.start) && Number.isInteger(f.end) &&
      f.start >= 0 && f.end <= text.length && f.start < f.end && text.slice(f.start, f.end) === f.quote;
    (valid ? ok : dropped).push(f);
  }
  return { ok, dropped };
}

function missing(category, title, note) {
  return { label: "missing", category, key: category, title, note, quote: null, start: null, end: null };
}

function analyze(text) {
  validateInput(text);

  const clauses = splitClauses(text);
  const responsibilities = D.detectResponsibilities(text);
  let found = [
    ...D.detectDeliverables(text),
    ...D.detectPages(text),
    ...D.detectFeatures(text),
    ...D.detectDates(text),
    ...D.detectBudget(text),
    ...responsibilities,
    ...D.detectConstraints(text, responsibilities),
    ...D.detectContext(text),
    ...D.detectDesignAnchors(text),
    ...D.detectRevisions(text),
    ...D.detectCompletion(text),
    ...D.detectVague(text),
  ];

  // Mentions of content or hosting only count as Unclear when no client responsibility covers them.
  const clientResp = responsibilities.filter((r) => r.owner === "client" || r.owner === "builder");
  found.push(...D.detectContentMentions(text).filter((c) => !clientResp.some((r) => D.overlaps(r, c))));
  found.push(...D.detectHostingMentions(text).filter((c) => !clientResp.some((r) => D.overlaps(r, c))));

  const has = (...cats) => found.some((f) => cats.includes(f.category) && f.label === "confirmed");
  const hasAny = (pred) => found.some(pred);
  const hasKey = (k) => found.some((f) => f.label !== "missing" && (f.key || f.category) === k);
  const isDigital = found.some((f) => f.category === "deliverable" && DIGITAL.test(f.quote)) || !has("deliverable");
  const contentCovered = found.some((f) => f.category === "responsibility" && /photos?|images?|text|content|logo/i.test(f.quote));
  const hostingCovered = found.some((f) => f.category === "responsibility" && /hosting|domain|server|deploy/i.test(f.quote));

  // Missing decisions: only reported when nothing in the request addresses them.
  if (!has("deliverable")) found.push(missing("deliverable", "What is being built", "No deliverable is named."));
  if (isDigital && !has("pages") && !hasKey("scope")) found.push(missing("scope", "Pages or screens", "No page or screen count or list is stated."));
  if (isDigital && !has("features")) found.push(missing("features", "Features", "No functions are named."));
  if (!has("deadline") && !hasKey("deadline")) found.push(missing("deadline", "Deadline", "No date or time span is stated."));
  if (!has("budget") && !hasKey("budget")) found.push(missing("budget", "Budget", "No amount or range is stated."));
  if (!has("done")) found.push(missing("done", "Definition of done", "The request does not say how completion is judged."));
  if (isDigital && !contentCovered && !hasKey("content")) found.push(missing("content", "Content", "Not stated who provides text, images or logo."));
  if (!has("design") && !hasKey("design")) found.push(missing("design", "Design direction", "No reference, colour or brand is given."));
  if (!has("context")) found.push(missing("context", "Purpose or audience", "The request does not say who it is for."));
  if (isDigital && !hostingCovered && !hasKey("hosting")) found.push(missing("hosting", "Hosting and domain", "Not stated who arranges hosting or the domain."));
  if (!has("revisions")) found.push(missing("revisions", "Revisions", "Number of change rounds is not stated."));

  const { ok, dropped } = verifyFindings(text, found);

  // Stable order: by position in the text, then missing items last.
  ok.sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity));
  const findings = ok.map((f, i) => {
    const id = `f${i + 1}`;
    const out = { id, ...f };
    if (f.start !== null) out.clauseIndex = clauseIndexAt(clauses, f.start);
    return out;
  });

  const { questions, total } = buildQuestions(findings);
  const brief = buildBrief(text, findings, questions);
  const count = (l) => findings.filter((f) => f.label === l).length;

  return {
    original: text,
    clauses,
    findings,
    brief,
    questions,
    questionsTotal: total,
    clientMessage: buildClientMessage(questions),
    meta: {
      version: VERSION,
      chars: text.length,
      counts: { confirmed: count("confirmed"), unclear: count("unclear"), missing: count("missing") },
      droppedUnverified: dropped.length,
      engine: "rule-based",
    },
  };
}

module.exports = { analyze, verifyFindings, InputError, MAX_CHARS };
