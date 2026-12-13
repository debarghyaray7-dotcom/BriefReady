"use strict";
// Rule-based detectors. Each one returns findings that carry the exact phrase and its offsets.
// Nothing here guesses: a detector only reports text that is literally in the request.

const { VAGUE } = require("./lexicon");

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const NUM_WORD = "(?:\\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten)";

function scan(text, regex, build) {
  const re = new RegExp(regex.source, regex.flags.includes("g") ? regex.flags : regex.flags + "g");
  const out = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m[0].length === 0) { re.lastIndex++; continue; }
    const f = build(m);
    if (!f) continue;
    out.push({ quote: m[0], start: m.index, end: m.index + m[0].length, ...f });
  }
  return out;
}

function uniqueByQuote(list) {
  const seen = new Set();
  return list.filter((f) => {
    const k = f.category + "|" + f.quote.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

const overlaps = (a, b) => a.start < b.end && b.start < a.end;

// ---------------------------------------------------------------- deliverables
function detectDeliverables(text) {
  const re = new RegExp(
    "\\b(?:(?:e-?commerce|business|company|personal|static|dynamic|responsive|portfolio|ecommerce)\\s+)?" +
      "(?:web\\s?site|web\\s?app(?:lication)?|landing\\s+page|mobile\\s+app|android\\s+app|ios\\s+app|app|online\\s+store|" +
      "e-?commerce\\s+(?:site|store)|logo|branding|poster|flyer|brochure|banner|video|animation|dashboard|chatbot|api|backend|" +
      "portal|newsletter|presentation|pitch\\s+deck|ui\\s+design|ux\\s+design|mockups?|prototype|plugin|extension|script|bot|game|crm|erp|software)\\b",
    "gi"
  );
  return uniqueByQuote(
    scan(text, re, () => ({ label: "confirmed", category: "deliverable", title: "Deliverable named", note: "A thing to be built is named in the request." }))
  );
}

// ---------------------------------------------------------------- pages
function detectPages(text) {
  const count = scan(
    text,
    new RegExp(`\\b(?:${NUM_WORD}|single)[\\s-]+(?:pages?|screens?)\\b`, "gi"),
    () => ({ label: "confirmed", category: "pages", title: "Number of pages or screens", note: "A page or screen count is stated." })
  );
  const named = scan(
    text,
    /\b(?:home|about(?:\s+us)?|contact(?:\s+us)?|services?|pricing|menu|gallery|portfolio|blog|faq|testimonials|team|shop|products?|login|sign[\s-]?up|checkout|cart|profile|careers)\s+(?:page|screen)s?\b/gi,
    () => ({ label: "confirmed", category: "pages", title: "Named page", note: "A specific page is named." })
  );
  return uniqueByQuote([...count, ...named]);
}

// ---------------------------------------------------------------- features
function detectFeatures(text) {
  const re = new RegExp(
    "\\b(?:log\\s?in|sign[\\s-]?up|registration|user\\s+accounts?|authentication|online\\s+payments?|payment\\s+gateway|payments?|checkout|shopping\\s+cart|" +
      "booking|appointments?|reservations?|search|filters?|contact\\s+form|newsletter\\s+signup|subscriptions?|admin\\s+(?:panel|dashboard)|cms|" +
      "live\\s+chat|chat|push\\s+notifications?|notifications?|comments?|reviews?|ratings?|gallery|blog|multi-?language|multilingual|dark\\s+mode|seo|analytics|" +
      "google\\s+maps|maps?|whatsapp|invoic(?:e|es|ing)|file\\s+upload|upload|export|pdf|responsive|mobile[\\s-]friendly|order\\s+tracking|wishlist|coupons?|discount\\s+codes?)\\b",
    "gi"
  );
  return uniqueByQuote(
    scan(text, re, () => ({ label: "confirmed", category: "features", title: "Feature named", note: "A specific function is named." }))
  );
}

// ---------------------------------------------------------------- dates, budget
function detectDates(text) {
  const out = [];
  const addExplicit = (re) =>
    out.push(...scan(text, re, () => ({ label: "confirmed", category: "deadline", title: "Date or duration", note: "A concrete date or time span is stated." })));

  addExplicit(new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b\\.?(?:,?\\s+\\d{4})?`, "gi"));
  addExplicit(new RegExp(`\\b${MONTH}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?:,?\\s+\\d{4})?`, "gi"));
  addExplicit(/\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/g);
  addExplicit(/\b\d{4}-\d{2}-\d{2}\b/g);
  addExplicit(new RegExp(`\\b(?:within|in|over|under|for)\\s+(?:the\\s+next\\s+)?${NUM_WORD}\\s*(?:-\\s*)?(?:hours?|days?|weeks?|months?)\\b`, "gi"));

  // Relative dates exist in the text but do not pin down a day, so they stay Unclear.
  out.push(
    ...scan(
      text,
      /\b(?:tomorrow|today|tonight|next\s+(?:week|month)|this\s+(?:week|month)|end\s+of\s+(?:the\s+)?(?:week|month|year))\b/gi,
      () => ({ label: "unclear", category: "deadline", title: "Relative date", note: "Relative wording; the exact day is not stated." })
    )
  );
  // Drop duplicates / spans swallowed by a longer date match.
  const dates = uniqueByQuote(out).sort((a, b) => b.end - b.start - (a.end - a.start));
  const kept = [];
  for (const d of dates) if (!kept.some((k) => overlaps(k, d))) kept.push(d);
  return kept;
}

function detectBudget(text) {
  const out = [];
  out.push(
    ...scan(
      text,
      /(?:₹|rs\.?|inr|\$|usd|eur|€|£)\s?\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lacs?|crores?|m)?\b/gi,
      () => ({ label: "confirmed", category: "budget", title: "Budget amount", note: "An amount of money is stated." })
    )
  );
  out.push(
    ...scan(
      text,
      /\b\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lacs?|rupees|rs|inr|usd|dollars)\b/gi,
      () => ({ label: "confirmed", category: "budget", title: "Budget amount", note: "An amount of money is stated." })
    )
  );
  const kept = [];
  for (const b of out.sort((a, b) => b.end - b.start - (a.end - a.start))) if (!kept.some((k) => overlaps(k, b))) kept.push(b);
  return kept;
}

// ---------------------------------------------------------------- responsibilities, constraints, context
function detectResponsibilities(text) {
  const client = scan(
    text,
    /\b(?:I|we|client)(?:'ll|\s+will|\s+can|\s+shall|\s+am\s+going\s+to|\s+would)\s+(?:be\s+)?(?:send|provide|share|give|supply|write|handle|arrange|buy|pay\s+for|host|manage)\b[^.!?\n;]*/gi,
    () => ({ label: "confirmed", category: "responsibility", title: "Client responsibility", note: "The client commits to doing this.", owner: "client" })
  );
  const builder = scan(
    text,
    /\byou(?:'ll|\s+(?:will|should|can|must|need\s+to|have\s+to))\s+[^.!?\n;]*/gi,
    () => ({ label: "confirmed", category: "responsibility", title: "Builder responsibility", note: "The builder is asked to do this.", owner: "builder" })
  );
  return [...client, ...builder];
}

function detectConstraints(text, responsibilities) {
  const tech = scan(
    text,
    /\b(?:using|in|with|on|via|built\s+with|based\s+on)\s+(?:react(?:\s?js)?|next\.?js|vue|angular|svelte|wordpress|shopify|wix|squarespace|webflow|django|flask|laravel|node(?:\.?js)?|express|php|python|java|flutter|react\s+native|kotlin|swift|figma|firebase|mongodb|mysql|postgres(?:ql)?|tailwind|bootstrap|html|aws|azure|vercel|netlify)\b/gi,
    () => ({ label: "confirmed", category: "constraint", title: "Technology constraint", note: "A technology is named." })
  );
  const rules = scan(
    text,
    /\b(?:must|has\s+to|have\s+to|needs?\s+to|only|no\s+more\s+than|at\s+most|at\s+least|without|do\s+not|don't|never)\b[^.!?\n;]*/gi,
    () => ({ label: "confirmed", category: "constraint", title: "Stated rule", note: "The request states a rule or limit." })
  );
  return [...tech, ...rules].filter((c) => !responsibilities.some((r) => overlaps(r, c)));
}

function detectContext(text) {
  const out = scan(
    text,
    /\bfor\s+(?:my|our|a|an|the)\s+[a-z][a-z&'-]*(?:\s+[a-z][a-z&'-]*){0,3}?(?=\s*(?:[,.!?;\n]|\b(?:quickly|asap|with|that|which|and|by|in|using|please|before|within|to)\b|$))/gi,
    () => ({ label: "confirmed", category: "context", title: "Who or what it is for", note: "The request says who or what the work is for." })
  );
  return uniqueByQuote(out).slice(0, 2);
}

// ---------------------------------------------------------------- other mentions
function detectDesignAnchors(text) {
  const out = [];
  out.push(...scan(text, /https?:\/\/\S+|www\.\S+/gi, () => ({ label: "confirmed", category: "design", title: "Reference link", note: "A link is given as a design reference." })));
  out.push(...scan(text, /\b(?:brand\s+guidelines?|style\s+guide|figma|mock-?ups?\s+(?:attached|provided)|colou?r\s+(?:scheme|palette)|our\s+colou?rs|brand\s+colou?rs)\b/gi, () => ({ label: "confirmed", category: "design", title: "Design asset", note: "A design asset or guideline is mentioned." })));
  out.push(...scan(text, /\b(?:red|blue|green|black|white|yellow|orange|purple|pink|teal|navy|gold|brown|grey|gray)\s+(?:and\s+(?:red|blue|green|black|white|yellow|orange|purple|pink|teal|navy|gold|brown|grey|gray)\s+)?(?:theme|colou?rs?|background|logo|branding)\b/gi, () => ({ label: "confirmed", category: "design", title: "Colour preference", note: "A colour is named." })));
  return uniqueByQuote(out);
}

function detectRevisions(text) {
  return scan(
    text,
    /\b(?:revisions?|rounds?\s+of\s+(?:changes|edits|feedback)|unlimited\s+changes|iterations?)\b/gi,
    () => ({ label: "confirmed", category: "revisions", title: "Revisions mentioned", note: "Revisions are mentioned." })
  );
}

function detectCompletion(text) {
  return scan(
    text,
    /\b(?:done\s+when|acceptance\s+criteria|sign[\s-]?off|handover|hand\s+over|accepted\s+when|approval\s+from)\b[^.!?\n;]*/gi,
    () => ({ label: "confirmed", category: "done", title: "Completion criterion", note: "The request says how completion is judged." })
  );
}

function detectHostingMentions(text) {
  return scan(
    text,
    /\b(?:hosting|domain(?:\s+name)?|servers?|deployment|maintenance)\b/gi,
    () => ({ label: "unclear", category: "hosting", title: "Hosting or maintenance mentioned", note: "Mentioned, but the request does not say who handles it." })
  );
}

function detectContentMentions(text) {
  return uniqueByQuote(
    scan(
      text,
      /\b(?:photos?|images?|pictures?|copy|content|product\s+(?:data|list)|descriptions?|brand\s+assets?|text)\b/gi,
      () => ({ label: "unclear", category: "content", title: "Content mentioned", note: "Content is mentioned, but who provides it is not stated." })
    )
  );
}

// ---------------------------------------------------------------- vague terms
function detectVague(text) {
  const out = [];
  for (const v of VAGUE) {
    const re = new RegExp(v.regex.source, v.regex.flags);
    let m;
    while ((m = re.exec(text)) !== null) {
      out.push({
        label: "unclear",
        category: "vague",
        vagueCategory: v.category,
        key: v.key,
        priority: v.priority,
        title: `Vague wording (${v.category})`,
        note: `"${m[0]}" does not settle a decision.`,
        choices: v.choices,
        question: v.question(m[0]),
        quote: m[0],
        start: m.index,
        end: m.index + m[0].length,
      });
    }
  }
  // If two lexicon entries matched the same span, keep one.
  out.sort((a, b) => a.start - b.start || b.end - a.end);
  const kept = [];
  for (const f of out) if (!kept.some((k) => overlaps(k, f))) kept.push(f);
  return kept;
}

module.exports = {
  detectDeliverables, detectPages, detectFeatures, detectDates, detectBudget,
  detectResponsibilities, detectConstraints, detectContext, detectDesignAnchors,
  detectRevisions, detectCompletion, detectHostingMentions, detectContentMentions, detectVague,
  overlaps,
};
