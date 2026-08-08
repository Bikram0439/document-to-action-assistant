const fs = require("fs");
const Project = require("../models/Project");
const Document = require("../models/Document");
const ExtractedItem = require("../models/ExtractedItem");
const { parseDocument } = require("../services/documentParser");
const { analyzeDocument, suggestMissingItems } = require("../services/aiService");
const { findConflicts } = require("../services/conflictDetector");
const { retrieveRelevantRules } = require("../services/knowledgeBaseService");

/**
 * Step 1: Upload up to 3 documents. Parses text + paragraph sections
 * immediately so sources are available before AI analysis even runs.
 */
async function uploadDocuments(req, res) {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: "Project not found." });

    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ error: "No files uploaded." });
    }

    const existingCount = project.documents.length;
    if (existingCount + files.length > 3) {
      files.forEach((f) => fs.unlinkSync(f.path));
      return res.status(400).json({
        error: `This project already has ${existingCount} document(s). Maximum is 3 total.`,
      });
    }

    const createdDocs = [];
    for (const file of files) {
      try {
        const { fileType, rawText, sections } = await parseDocument(file.path, file.originalname);
        const doc = await Document.create({
          project: project._id,
          originalName: file.originalname,
          fileType,
          rawText,
          sections,
        });
        createdDocs.push(doc);
      } finally {
        fs.unlink(file.path, () => {}); // temp file no longer needed, text is stored in DB
      }
    }

    project.documents.push(...createdDocs.map((d) => d._id));
    project.status = "uploading";
    await project.save();

    res.status(201).json(createdDocs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * Steps 2-8: run AI analysis across all documents in the project:
 *  - classify each document's type
 *  - extract facts/decisions/assumptions/risks/open questions/action items with sources
 *  - detect conflicts across items
 *  - retrieve relevant knowledge-base rules
 *  - suggest missing questions/actions
 * Nothing here is auto-approved; everything lands with status "proposed".
 */
async function analyzeProject(req, res) {
  try {
    const project = await Project.findById(req.params.id).populate("documents");
    if (!project) return res.status(404).json({ error: "Project not found." });
    if (project.documents.length === 0) {
      return res.status(400).json({ error: "Upload at least one document before analyzing." });
    }

    project.status = "analyzing";
    await project.save();

    // Clear any previous proposed (not yet reviewed) items from a prior run,
    // so re-running analysis doesn't duplicate. Keep anything the user already touched.
    await ExtractedItem.deleteMany({
      project: project._id,
      status: "proposed",
      userClassification: null,
    });

    const allNewItems = [];

    for (const doc of project.documents) {
      const analysis = await analyzeDocument(doc);

      doc.documentType = analysis.documentType || "Unknown";
      doc.documentTypeConfidence = analysis.documentTypeConfidence ?? 0;
      doc.documentTypeReasoning = analysis.documentTypeReasoning || "";
      await doc.save();

      const sectionMap = new Map(doc.sections.map((s) => [s.sectionId, s]));

      for (const item of analysis.items || []) {
        const section = sectionMap.get(item.sectionId);
        const sectionLabel = section ? section.label : "Unknown section";

        const created = await ExtractedItem.create({
          project: project._id,
          category: item.category,
          text: item.text,
          aiConfidence: item.confidence ?? 0.5,
          status: "proposed",
          sources: [
            {
              document: doc._id,
              documentName: doc.originalName,
              sectionLabel,
              quote: item.quote || "",
            },
          ],
          actionItemState: item.category === "action_item" ? "suggested" : undefined,
        });
        allNewItems.push(created);
      }
    }

    // Step 5: conflict detection across all current items (new + previously kept)
    const allItems = await ExtractedItem.find({ project: project._id });
    const { itemToGroup } = await findConflicts(allItems);
    for (const item of allItems) {
      const conflict = itemToGroup[item._id.toString()];
      if (conflict) {
        item.conflictGroup = conflict.groupId;
        item.conflictExplanation = conflict.explanation;
        await item.save();
      }
    }

    // Step 7: knowledge base retrieval against current items
    const matchedRules = await retrieveRelevantRules(allItems);

    // Step 8: suggest missing questions/actions
    const itemsSummary = allItems.map((i) => ({ category: i.category, text: i.text }));
    const kbSummary = matchedRules.map((r) => ({ title: r.title, description: r.description }));
    const suggestions = await suggestMissingItems(itemsSummary, kbSummary);

    for (const q of suggestions.suggestedOpenQuestions || []) {
      await ExtractedItem.create({
        project: project._id,
        category: "open_question",
        text: q,
        aiConfidence: 0.5,
        status: "proposed",
        sources: [],
        isAiSuggestedMissingItem: true,
      });
    }
    for (const a of suggestions.suggestedActionItemsToConsider || []) {
      await ExtractedItem.create({
        project: project._id,
        category: "action_item",
        text: a,
        aiConfidence: 0.5,
        status: "proposed",
        actionItemState: "suggested",
        sources: [],
        isAiSuggestedMissingItem: true,
      });
    }

    project.status = "review";
    await project.save();

    res.json({
      message: "Analysis complete.",
      documentsAnalyzed: project.documents.length,
      itemsExtracted: allNewItems.length,
      conflictsFound: Object.keys(itemToGroup).length,
      knowledgeBaseRulesMatched: matchedRules.map((r) => r.title),
      missingItemsSuggested:
        (suggestions.suggestedOpenQuestions || []).length +
        (suggestions.suggestedActionItemsToConsider || []).length,
    });
  } catch (err) {
    // Roll project status back so the user can retry
    await Project.findByIdAndUpdate(req.params.id, { status: "uploading" });
    res.status(500).json({ error: err.message });
  }
}

/**
 * Step 9: user review actions on a single extracted item -
 * edit text, approve, reject, mark as fact/assumption/unresolved,
 * approve/edit/reject an action item, or explain a conflict resolution.
 */
async function updateItem(req, res) {
  try {
    const item = await ExtractedItem.findById(req.params.itemId);
    if (!item) return res.status(404).json({ error: "Item not found." });

    const { text, status, userClassification, actionItemState, conflictResolution } = req.body;

    if (text !== undefined && text !== item.text) {
      item.text = text;
      item.status = "edited";
      item.createdBy = item.createdBy; // provenance stays "ai" even if user edits wording
    }
    if (status !== undefined) {
      if (!["proposed", "approved", "rejected", "edited"].includes(status)) {
        return res.status(400).json({ error: "Invalid status." });
      }
      item.status = status;
    }
    if (userClassification !== undefined) {
      if (![null, "fact", "assumption", "unresolved"].includes(userClassification)) {
        return res.status(400).json({ error: "Invalid classification." });
      }
      item.userClassification = userClassification;
    }
    if (actionItemState !== undefined) {
      if (item.category !== "action_item") {
        return res.status(400).json({ error: "actionItemState only applies to action items." });
      }
      if (!["suggested", "approved", "edited", "rejected"].includes(actionItemState)) {
        return res.status(400).json({ error: "Invalid actionItemState." });
      }
      item.actionItemState = actionItemState;
    }
    if (conflictResolution !== undefined) {
      item.conflictResolution = conflictResolution;
    }

    await item.save();
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deleteItem(req, res) {
  try {
    const item = await ExtractedItem.findByIdAndDelete(req.params.itemId);
    if (!item) return res.status(404).json({ error: "Item not found." });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { uploadDocuments, analyzeProject, updateItem, deleteItem };
