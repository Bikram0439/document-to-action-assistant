const mongoose = require("mongoose");

// A small organizational knowledge base of standards/rules the AI checks
// extracted requirements/decisions against, e.g. "Every API must have Authentication".
const KnowledgeBaseRuleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    // keywords used for lightweight retrieval against extracted items
    keywords: { type: [String], default: [] },
    category: {
      type: String,
      enum: ["security", "api-design", "testing", "documentation", "process", "other"],
      default: "other",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("KnowledgeBaseRule", KnowledgeBaseRuleSchema);
