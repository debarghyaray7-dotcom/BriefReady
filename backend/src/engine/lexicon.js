"use strict";
// Vague-term lexicon. Each entry flags wording that sounds specific but does not settle a decision.
// `key` links the term to the question it should produce (see questions.js).

const VAGUE = [
  {
    category: "style", key: "design", priority: "Medium",
    terms: ["modern", "sleek", "contemporary", "trendy", "clean", "minimal", "minimalist", "stylish", "elegant", "fancy", "cool"],
    question: (q) => `You said "${q}". Can you share one or two example sites or designs you like?`,
    choices: ["Light and minimal", "Bold and colourful", "Match an example I will share"],
  },
  {
    category: "time", key: "deadline", priority: "High",
    terms: ["asap", "as soon as possible", "quickly", "quick", "fast", "urgent", "urgently", "soon", "right away", "immediately", "rush", "in a hurry", "jaldi", "turant", "fatafat"],
    question: (q) => `You said "${q}". What is the exact deadline, and is it fixed?`,
    choices: ["A specific date", "Within a set number of days or weeks", "Flexible"],
  },
  {
    category: "scope", key: "scope", priority: "High",
    terms: ["simple", "basic", "standard", "normal", "regular", "small", "medium-sized"],
    question: (q) => `You said "${q}". Which pages, screens or functions should be included?`,
    choices: ["Single page", "Up to 5 pages", "I will send a page list"],
  },
  {
    category: "quantity", key: "scope", priority: "High",
    terms: ["few", "several", "many", "a lot of", "lots of", "some", "etc", "and so on", "and more", "stuff", "things like"],
    question: (q) => `You said "${q}". Can you give the exact number or a full list?`,
    choices: ["An exact number", "A written list", "To be decided together"],
  },
  {
    category: "usability", key: "usability", priority: "Low",
    terms: ["user-friendly", "user friendly", "intuitive", "easy to use", "easy", "smooth", "seamless"],
    question: (q) => `You said "${q}". Who will use it, and what should they be able to do easily?`,
    choices: ["Non-technical customers", "Staff or admins", "Both"],
  },
  {
    category: "quality", key: "quality", priority: "Medium",
    terms: ["professional", "high quality", "high-quality", "good", "great", "best", "nice", "beautiful", "attractive", "awesome", "amazing", "robust", "scalable", "secure", "reliable", "perfect"],
    question: (q) => `You said "${q}". How will we both judge that it meets this?`,
    choices: ["Matches an example I share", "A checklist we agree on", "Your approval after a draft"],
  },
  {
    category: "cost", key: "budget", priority: "High",
    terms: ["cheap", "affordable", "low cost", "low-cost", "low budget", "budget-friendly", "reasonable price", "reasonable", "tight budget", "limited budget", "budget is low", "low-budget"],
    question: (q) => `You said "${q}". What is your budget range?`,
    choices: ["A fixed amount", "A range", "Open to a quote"],
  },
  {
    category: "reference", key: "design", priority: "Medium",
    terms: ["similar to", "something like", "just like", "same as", "like facebook", "like amazon", "like uber"],
    question: (q) => `You said "${q}". Which exact site or feature should we copy, and which parts?`,
    choices: ["The whole layout", "Only specific features", "Only the look and feel"],
  },
];

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
}

// Longest terms first so "as soon as possible" wins over "soon".
const COMPILED = VAGUE.map((v) => {
  const sorted = [...v.terms].sort((a, b) => b.length - a.length);
  const body = sorted.map(escapeRe).join("|");
  return { ...v, regex: new RegExp(`(?<![\\w-])(?:${body})(?![\\w-])`, "gi") };
});

module.exports = { VAGUE: COMPILED };
