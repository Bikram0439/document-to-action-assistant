const { detectConflicts } = require("./aiService");

/**
 * Runs AI-based conflict detection over the project's current extracted items
 * and returns a map of itemId -> conflictGroupId, plus the explanations.
 */
async function findConflicts(extractedItems) {
  // Only compare within categories where conflicts are meaningful.
  const relevantCategories = ["fact", "decision", "assumption"];
  const candidates = extractedItems.filter((i) => relevantCategories.includes(i.category));

  if (candidates.length < 2) {
    return { itemToGroup: {}, groups: [] };
  }

  const summary = candidates.map((i) => ({
    id: i._id.toString(),
    category: i.category,
    text: i.text,
    sourceDocument: i.sources[0]?.documentName || "unknown",
  }));

  const groups = await detectConflicts(summary);

  const itemToGroup = {};
  groups.forEach((g) => {
    g.itemIds.forEach((id) => {
      itemToGroup[id] = { groupId: g.groupId, explanation: g.explanation, subject: g.subject };
    });
  });

  return { itemToGroup, groups };
}

module.exports = { findConflicts };
