const mongoose = require("mongoose");

const SourceSchema = new mongoose.Schema(
  {
    document: { type: mongoose.Schema.Types.ObjectId, ref: "Document", required: true },
    documentName: { type: String, required: true },
    sectionLabel: { type: String, required: true }, // e.g. "Page 3, Paragraph 2"
    quote: { type: String, default: "" }, // short excerpt supporting the item
  },
  { _id: false }
);

const ExtractedItemSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },

    category: {
      type: String,
      enum: ["fact", "decision", "assumption", "risk", "open_question", "action_item"],
      required: true,
    },

    text: { type: String, required: true }, // the extracted statement, editable by user

    // AI's original classification confidence for confirmed-vs-interpretation
    aiConfidence: { type: Number, default: 0 }, // 0 = pure interpretation, 1 = fully confirmed

    // status: what the AI proposed vs what the user decided
    status: {
      type: String,
      enum: ["proposed", "approved", "rejected", "edited"],
      default: "proposed",
    },

    // user's manual classification override (fact / assumption / unresolved)
    userClassification: {
      type: String,
      enum: ["fact", "assumption", "unresolved", null],
      default: null,
    },

    sources: { type: [SourceSchema], default: [] },

    // Only relevant for category = action_item. AI suggests, never auto-creates a task.
    actionItemState: {
      type: String,
      enum: ["suggested", "approved", "edited", "rejected", null],
      default: undefined,
    },

    // Only relevant for category = risk / suggestion sourced from knowledge base
    relatedKnowledgeBaseRule: { type: mongoose.Schema.Types.ObjectId, ref: "KnowledgeBaseRule", default: null },

    // Conflict linkage - populated by conflict detector
    conflictGroup: { type: String, default: null }, // items sharing this id are in conflict
    conflictExplanation: { type: String, default: "" }, // AI's explanation of the conflict
    conflictResolution: { type: String, default: "" }, // user's note explaining resolution

    isAiSuggestedMissingItem: { type: Boolean, default: false }, // e.g. suggested missing question

    createdBy: { type: String, enum: ["ai", "user"], default: "ai" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ExtractedItem", ExtractedItemSchema);
