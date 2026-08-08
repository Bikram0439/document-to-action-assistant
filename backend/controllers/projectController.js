const Project = require("../models/Project");
const Document = require("../models/Document");
const ExtractedItem = require("../models/ExtractedItem");

async function createProject(req, res) {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: "Project name is required." });
    }
    const project = await Project.create({ name: name.trim() });
    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getProject(req, res) {
  try {
    const project = await Project.findById(req.params.id).populate("documents");
    if (!project) return res.status(404).json({ error: "Project not found." });
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function listProjects(req, res) {
  try {
    const projects = await Project.find({}).sort({ createdAt: -1 }).select("name status createdAt");
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getProjectItems(req, res) {
  try {
    const items = await ExtractedItem.find({ project: req.params.id }).populate({
      path: "sources.document",
      select: "originalName documentType",
    });

    const grouped = {
      fact: [],
      decision: [],
      assumption: [],
      risk: [],
      open_question: [],
      action_item: [],
    };
    items.forEach((item) => {
      if (grouped[item.category]) grouped[item.category].push(item);
    });

    res.json(grouped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

/**
 * Save Project Summary (Step 10).
 * Only items the user has explicitly approved, or manually classified,
 * or approved action items, are included. The AI never auto-saves anything;
 * this endpoint only runs on explicit user action.
 */
async function saveProjectSummary(req, res) {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: "Project not found." });

    const items = await ExtractedItem.find({ project: req.params.id });

    const includable = (item) =>
      item.status === "approved" ||
      item.status === "edited" ||
      item.userClassification !== null ||
      item.actionItemState === "approved" ||
      item.actionItemState === "edited";

    const included = items.filter(includable);

    if (included.length === 0) {
      return res.status(400).json({
        error: "Nothing to save yet. Approve, edit, or classify at least one item first.",
      });
    }

    const byCategory = (cat) => included.filter((i) => i.category === cat).map((i) => i._id);

    project.savedSummary = {
      savedAt: new Date(),
      facts: byCategory("fact"),
      decisions: byCategory("decision"),
      assumptions: byCategory("assumption"),
      risks: byCategory("risk"),
      openQuestions: byCategory("open_question"),
      actionItems: included
        .filter((i) => i.category === "action_item" && i.actionItemState === "approved" || i.actionItemState === "edited")
        .map((i) => i._id),
    };
    project.status = "saved";
    await project.save();

    const populated = await Project.findById(project._id).populate({
      path:
        "savedSummary.facts savedSummary.decisions savedSummary.assumptions savedSummary.risks savedSummary.openQuestions savedSummary.actionItems",
      populate: { path: "sources.document", select: "originalName documentType" },
    });

    res.json(populated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getProjectSummary(req, res) {
  try {
    const project = await Project.findById(req.params.id).populate({
      path:
        "savedSummary.facts savedSummary.decisions savedSummary.assumptions savedSummary.risks savedSummary.openQuestions savedSummary.actionItems",
      populate: { path: "sources.document", select: "originalName documentType" },
    });
    if (!project) return res.status(404).json({ error: "Project not found." });
    if (!project.savedSummary || !project.savedSummary.savedAt) {
      return res.status(404).json({ error: "This project has not been saved yet." });
    }
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  createProject,
  getProject,
  listProjects,
  getProjectItems,
  saveProjectSummary,
  getProjectSummary,
};
