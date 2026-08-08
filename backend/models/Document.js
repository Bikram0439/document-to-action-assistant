const mongoose = require("mongoose");

const SectionSchema = new mongoose.Schema(
  {
    sectionId: { type: String, required: true }, // e.g. "p3" or "page-2-para-1"
    label: { type: String, required: true }, // human readable, e.g. "Page 2, Paragraph 1"
    text: { type: String, required: true },
  },
  { _id: false }
);

const DocumentSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
    originalName: { type: String, required: true },
    fileType: { type: String, enum: ["pdf", "docx", "txt", "md"], required: true },
    rawText: { type: String, required: true },
    sections: { type: [SectionSchema], default: [] },
    documentType: {
      type: String,
      enum: [
        "Meeting Notes",
        "Requirement Draft",
        "Implementation Notes",
        "Project Update",
        "Decision Record",
        "Unknown",
      ],
      default: "Unknown",
    },
    documentTypeConfidence: { type: Number, default: 0 }, // 0-1
    documentTypeReasoning: { type: String, default: "" },
    uploadedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Document", DocumentSchema);
