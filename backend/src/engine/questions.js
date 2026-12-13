"use strict";
// Turns Unclear and Missing findings into a short, prioritised list of questions for the client.

const MISSING = {
  deliverable: { priority: "High", weight: 5, text: "What exactly do you want built (for example a website, an app or a logo)?" },
  scope: { priority: "High", weight: 4, text: "How many pages or screens do you need, and which ones?" },
  features: { priority: "High", weight: 4, text: "What must it be able to do? Please list the main features." },
  deadline: { priority: "High", weight: 3, text: "What is the deadline, and is it fixed?" },
  budget: { priority: "High", weight: 3, text: "What is your budget or budget range?" },
  done: { priority: "High", weight: 2, text: "How will we agree that the work is finished?" },
  content: { priority: "Medium", weight: 2, text: "Who will provide the text, images and logo?" },
  design: { priority: "Medium", weight: 2, text: "Do you have a brand, colours or example sites we should follow?" },
  context: { priority: "Medium", weight: 2, text: "Who is this for, and what is its main goal?" },
  hosting: { priority: "Medium", weight: 1, text: "Who will arrange and pay for hosting and the domain?" },
  quality: { priority: "Medium", weight: 1, text: "How will we judge that the quality is what you expect?" },
  revisions: { priority: "Low", weight: 1, text: "How many rounds of changes should be included?" },
  usability: { priority: "Low", weight: 1, text: "Who will use it, and what should they find easy?" },
};

const UNCLEAR_BY_CATEGORY = {
  deadline: (q) => `You said "${q}". What is the exact date?`,
  hosting: (q) => `You mention "${q}". Who will arrange and pay for it?`,
  content: (q) => `You mention "${q}". Who will provide it, and in what format?`,
};

const RANK = { High: 0, Medium: 1, Low: 2 };

function keyOf(f) {
  return f.key || f.category;
}

function buildQuestions(findings, limit = 8) {
  const groups = new Map();
  for (const f of findings) {
    if (f.label === "confirmed") continue;
    const key = keyOf(f);
    if (!MISSING[key]) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(f);
  }

  const all = [];
  for (const [key, items] of groups) {
    const base = MISSING[key];
    const withText = items.find((f) => f.question) || items.find((f) => f.quote && UNCLEAR_BY_CATEGORY[f.category]);
    const text = withText
      ? withText.question || UNCLEAR_BY_CATEGORY[withText.category](withText.quote)
      : base.text;
    const priority = items.some((f) => f.priority) ? items.find((f) => f.priority).priority : base.priority;
    const quotes = [...new Set(items.filter((f) => f.quote).map((f) => f.quote))];
    const choices = (items.find((f) => f.choices) || {}).choices || null;
    all.push({
      key,
      priority: RANK[base.priority] < RANK[priority] ? base.priority : priority,
      text,
      reason: quotes.length ? `Unclear wording: ${quotes.map((q) => `"${q}"`).join(", ")}` : "Not stated in the request",
      choices,
      basedOn: items.map((f) => f.id),
      weight: base.weight + items.length,
    });
  }

  all.sort((a, b) => RANK[a.priority] - RANK[b.priority] || b.weight - a.weight);
  const questions = all.slice(0, limit).map((q, i) => ({ id: `q${i + 1}`, ...q }));
  return { questions, total: all.length };
}

function buildClientMessage(questions) {
  if (!questions.length) return "";
  const lines = questions.map((q, i) => `${i + 1}. ${q.text}`);
  return `Hi, thanks for the details. Before I start, could you please clarify a few points?\n\n${lines.join("\n")}\n\nThanks!`;
}

module.exports = { buildQuestions, buildClientMessage };
