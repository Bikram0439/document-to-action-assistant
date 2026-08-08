require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const KnowledgeBaseRule = require("../models/KnowledgeBaseRule");

const rules = [
  {
    title: "Every API must have authentication",
    description: "All REST API endpoints must be protected by an authentication mechanism (e.g. JWT, OAuth, API key).",
    keywords: ["api", "endpoint", "rest", "authentication", "auth", "login"],
    category: "security",
  },
  {
    title: "Every API must have logging",
    description: "All API endpoints should log requests and errors for observability and debugging.",
    keywords: ["api", "endpoint", "logging", "log", "error"],
    category: "api-design",
  },
  {
    title: "Passwords must be hashed",
    description: "User passwords must never be stored in plain text; use a strong hashing algorithm (e.g. bcrypt).",
    keywords: ["password", "credential", "login", "signup", "authentication"],
    category: "security",
  },
  {
    title: "New features require automated tests",
    description: "Any new feature or API endpoint should ship with at least basic automated tests before release.",
    keywords: ["test", "testing", "unit test", "qa", "feature"],
    category: "testing",
  },
  {
    title: "Decisions must have a named owner",
    description: "Every project decision should be attributable to a specific person or role responsible for it.",
    keywords: ["decision", "owner", "responsible", "approve"],
    category: "process",
  },
  {
    title: "Client-facing changes need documentation",
    description: "Any change that affects client-visible behavior (API contracts, UI flows) must be documented before release.",
    keywords: ["client", "documentation", "docs", "api contract", "release"],
    category: "documentation",
  },
];

async function seed() {
  await connectDB();
  await KnowledgeBaseRule.deleteMany({});
  await KnowledgeBaseRule.insertMany(rules);
  console.log(`[seed] Inserted ${rules.length} knowledge base rules.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
