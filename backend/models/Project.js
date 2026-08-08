const mongoose = require("mongoose");

const ProjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    status: {
      type: String,
      enum: ["uploading", "analyzing", "review", "saved"],
      default: "uploading",
    },
    documents: [{ type: mongoose.Schema.Types.ObjectId, ref: "Document" }],

    // Final saved summary, only populated once the user clicks "Save Project Summary"
    savedSummary: {
      savedAt: { type: Date },
      facts: [{ type: mongoose.Schema.Types.ObjectId, ref: "ExtractedItem" }],
      decisions: [{ type: mongoose.Schema.Types.ObjectId, ref: "ExtractedItem" }],
      assumptions: [{ type: mongoose.Schema.Types.ObjectId, ref: "ExtractedItem" }],
      risks: [{ type: mongoose.Schema.Types.ObjectId, ref: "ExtractedItem" }],
      openQuestions: [{ type: mongoose.Schema.Types.ObjectId, ref: "ExtractedItem" }],
      actionItems: [{ type: mongoose.Schema.Types.ObjectId, ref: "ExtractedItem" }],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Project", ProjectSchema);
