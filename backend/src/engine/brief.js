"use strict";
// Builds the draft brief and checklist from CONFIRMED findings only.
// A field with no confirmed source says "To be confirmed"; values are the client's own quoted words.

const TBC = "To be confirmed";

const FIELDS = [
  { key: "type", label: "Project type" },
  { key: "context", label: "Purpose or audience" },
  { key: "pages", label: "Pages or screens" },
  { key: "features", label: "Features" },
  { key: "tech", label: "Technology and rules" },
  { key: "deadline", label: "Deadline" },
  { key: "budget", label: "Budget" },
  { key: "responsibilities", label: "Who does what" },
  { key: "content", label: "Content (text, images, logo)" },
  { key: "design", label: "Design direction" },
  { key: "revisions", label: "Revisions" },
  { key: "done", label: "Definition of done" },
  { key: "hosting", label: "Hosting and domain" },
];

const FIELD_FOR = {
  deliverable: "type", context: "context", pages: "pages", scope: "pages", features: "features",
  constraint: "tech", deadline: "deadline", budget: "budget", responsibility: "responsibilities",
  design: "design", revisions: "revisions", done: "done", hosting: "hosting", content: "content",
};

const CONTENT_WORDS = /\b(?:photos?|images?|pictures?|text|copy|content|logo|branding|videos?|descriptions?|product\s+(?:data|list)|brand\s+assets?)\b/i;
const HOSTING_WORDS = /\b(?:hosting|domain|server|deploy)/i;

function confirmedFor(fieldKey, confirmed) {
  const direct = confirmed.filter((f) => FIELD_FOR[f.category] === fieldKey);
  // A confirmed responsibility that mentions content or hosting also settles that field.
  if (fieldKey === "content") direct.push(...confirmed.filter((f) => f.category === "responsibility" && CONTENT_WORDS.test(f.quote)));
  if (fieldKey === "hosting") direct.push(...confirmed.filter((f) => f.category === "responsibility" && HOSTING_WORDS.test(f.quote)));
  return [...new Set(direct)].sort((a, b) => a.start - b.start);
}

function buildBrief(text, findings, questions) {
  const confirmed = findings.filter((f) => f.label === "confirmed");
  const unclear = findings.filter((f) => f.label === "unclear");

  const fields = FIELDS.map((def) => {
    const sources = confirmedFor(def.key, confirmed);
    const open = unclear.filter((f) => FIELD_FOR[f.key || f.category] === def.key).map((f) => f.quote);
    if (sources.length) {
      const quotes = [...new Set(sources.map((s) => s.quote.trim()))];
      return {
        key: def.key, label: def.label, status: "confirmed", value: quotes.join("; "),
        sources: sources.map((s) => ({ findingId: s.id, quote: s.quote, start: s.start, end: s.end })),
        open: [...new Set(open)],
      };
    }
    return { key: def.key, label: def.label, status: "to_confirm", value: null, sources: [], open: [...new Set(open)] };
  });

  const checklist = [];
  const prefix = { deliverable: "Deliver", pages: "Page", features: "Feature", constraint: "Follow", deadline: "Deadline", budget: "Budget", responsibility: "Responsibility" };
  for (const f of confirmed) {
    if (!prefix[f.category]) continue;
    checklist.push({ status: "confirmed", text: `${prefix[f.category]}: ${f.quote.trim()}`, findingId: f.id });
  }
  for (const fd of fields) {
    if (fd.status !== "to_confirm") continue;
    const extra = fd.open.length ? ` (unclear: ${fd.open.map((o) => `"${o}"`).join(", ")})` : "";
    checklist.push({ status: "to_confirm", text: `Confirm ${fd.label.toLowerCase()}${extra}`, fieldKey: fd.key });
  }

  const openPoints = [...new Set(unclear.map((f) => f.quote))];

  const md = [];
  md.push("# Project brief (draft)", "", "> Built only from what the request states. Anything else is marked To be confirmed.", "");
  md.push("## Original request", "", ...text.split("\n").map((l) => `> ${l}`), "");
  md.push("## Brief", "");
  for (const f of fields) md.push(`- **${f.label}:** ${f.status === "confirmed" ? f.value : TBC}${f.status === "to_confirm" && f.open.length ? ` (unclear: ${f.open.map((o) => `"${o}"`).join(", ")})` : ""}`);
  md.push("", "## Checklist", "");
  for (const c of checklist) md.push(`- [ ] ${c.text}${c.status === "to_confirm" ? "" : ""}`);
  if (questions.length) {
    md.push("", "## Questions for the client", "");
    questions.forEach((q, i) => md.push(`${i + 1}. [${q.priority}] ${q.text}`));
  }
  return { fields, checklist, openPoints, markdown: md.join("\n") };
}

module.exports = { buildBrief, TBC };
