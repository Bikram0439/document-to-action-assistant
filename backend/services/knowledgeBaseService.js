const KnowledgeBaseRule = require("../models/KnowledgeBaseRule");

/**
 * Lightweight keyword-based retrieval (no vector DB needed for a small KB).
 * Returns rules whose keywords appear in the combined text of the given items.
 */
async function retrieveRelevantRules(items) {
  const rules = await KnowledgeBaseRule.find({});
  if (rules.length === 0) return [];

  const combinedText = items.map((i) => i.text.toLowerCase()).join(" \n ");

  const matched = rules.filter((rule) =>
    rule.keywords.some((kw) => combinedText.includes(kw.toLowerCase()))
  );

  return matched;
}

module.exports = { retrieveRelevantRules };
