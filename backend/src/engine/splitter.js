"use strict";
// Splits text into clauses while keeping exact character offsets into the original string.
// Offsets are what let every finding point back to the client's own words.

function splitClauses(text) {
  const clauses = [];
  const re = /[^.!?\n;]+[.!?;]*/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const raw = m[0];
    const lead = raw.length - raw.trimStart().length;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const start = m.index + lead;
    clauses.push({ index: clauses.length, start, end: start + trimmed.length, text: trimmed });
  }
  return clauses;
}

function clauseIndexAt(clauses, pos) {
  for (const c of clauses) if (pos >= c.start && pos < c.end) return c.index;
  // A match can start in whitespace between clauses; attach it to the next clause.
  for (const c of clauses) if (pos < c.start) return c.index;
  return clauses.length ? clauses[clauses.length - 1].index : 0;
}

module.exports = { splitClauses, clauseIndexAt };
