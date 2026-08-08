# Document-to-Action Project Assistant

An AI-powered project assistant. Upload up to 3 project documents (meeting notes,
requirement drafts, implementation notes, project updates, decision records) and the
AI extracts structured, **source-linked** information: confirmed facts, decisions,
assumptions, risks, open questions, and suggested action items. It flags conflicting
statements and cross-checks against a small organizational knowledge base. **The AI
never auto-saves or auto-assigns anything** — the user reviews, edits, approves,
rejects, or classifies every item before a final summary is saved.

This directly implements Option A of the assignment.

## How each requirement is implemented

| Requirement | Where |
|---|---|
| Up to 3 documents, PDF/DOCX/TXT/MD | `backend/middleware/upload.js`, `backend/services/documentParser.js` |
| Identify document type | `aiService.analyzeDocument` → `documentType` field |
| Extract facts/decisions/assumptions/risks/open questions/action items | `aiService.analyzeDocument` → `items[]` |
| Distinguish confirmed info from interpretation | `confidence` score per item → shown as "✅ Fact-like" vs "⚠ Assumption" in the UI |
| Repeated/conflicting statement detection | `services/conflictDetector.js` + `aiService.detectConflicts` |
| Every item linked to source document + section | Documents are split into page/paragraph sections during upload (`documentParser.js`); every extracted item stores `sources[].documentName` + `sectionLabel` + a short quote |
| Small organizational knowledge base retrieval | `models/KnowledgeBaseRule.js`, `services/knowledgeBaseService.js`, seeded via `npm run seed` |
| Suggest missing questions/actions | `aiService.suggestMissingItems`, flagged in the UI as "AI-suggested gap" |
| User can correct extracted info | Edit button on every item |
| Mark as fact/assumption/unresolved | Classify dropdown on every item |
| Resolve/explain conflicts | Conflict box with a resolution note field, shown only on items in a conflict group |
| Edit/approve/reject action items | Dedicated action-item controls (separate from the general approve/reject, since actions require AI to never auto-assign them) |
| Save reviewed project action summary | "Save Project Summary" button — only includes items the user has approved, edited, or classified |
| View source for each saved item | Summary page shows the source tag under every saved item |
| AI must not create or assign tasks automatically | Action items are always created with `actionItemState: "suggested"` and are excluded from the saved summary unless the user explicitly approves or edits them |

## Tech stack

- **Frontend:** React (Vite) + Tailwind CSS
- **Backend:** Node.js + Express
- **Database:** MongoDB (Mongoose)
- **AI:** Google Gemini API (`gemini-1.5-flash` by default, configurable)

## Project structure

```
document-action-assistant/
  backend/
    config/db.js              MongoDB connection
    models/                   Project, Document, ExtractedItem, KnowledgeBaseRule
    services/
      documentParser.js       PDF/DOCX/TXT/MD → text + paragraph-level sections
      aiService.js            Gemini prompts: classify, extract, detect conflicts, suggest gaps
      conflictDetector.js     Orchestrates AI conflict detection over current items
      knowledgeBaseService.js Keyword retrieval against the small KB
    controllers/               Route handlers (project + document/review logic)
    routes/                    Express routers
    middleware/upload.js       Multer config (max 3 files, 15MB each, pdf/docx/txt/md only)
    seed/seedKnowledgeBase.js  Seeds ~6 sample organizational standards
    server.js
  frontend/
    src/
      pages/                  HomePage, UploadPage, ReviewPage, SummaryPage
      components/             FlowStepper, ExtractedItemCard, SourceTag
      api/api.js              Axios client for the backend API
```

## Setup

### 1. Prerequisites
- Node.js 18+
- MongoDB running locally, or a MongoDB Atlas connection string
- A Gemini API key: https://aistudio.google.com/apikey

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set MONGO_URI and GEMINI_API_KEY
npm run seed   # loads the sample organizational knowledge base
npm run dev    # starts on http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev    # starts on http://localhost:5173, proxies /api to :5000
```

Open http://localhost:5173.

## Using it

1. **Home** — create a project.
2. **Upload** — add up to 3 documents, then "Run AI Analysis".
3. **Review** — for every extracted item: read its source, approve/edit/reject it,
   optionally reclassify it as fact/assumption/unresolved. Conflicting items are
   outlined in red with an explanation and a field to note how you resolved it.
   Action items have their own approve/edit/reject controls, since the AI is not
   allowed to create or assign tasks on its own.
4. **Save Project Summary** — only items you've approved, edited, or classified are
   included. This is the only action that persists a final summary.
5. **Summary** — the saved, reviewed project action summary, with the source shown
   under every item.

## Notes on the AI layer

- All AI calls request structured JSON only (`responseMimeType: "application/json"`)
  and are parsed defensively.
- Extraction is grounded: the prompt requires every item to cite a real `sectionId`
  from the document (generated by `documentParser.js` from actual paragraph
  boundaries) plus a short supporting quote, and instructs the model not to invent
  information beyond what's in the text.
- Confidence scores from the extraction step drive the "confirmed fact" vs
  "assumption" labeling in the UI (Step 4 of the spec) — this is separate from, and
  in addition to, the user's own manual classification.
- Conflict detection and gap-suggestion are separate, smaller AI calls that only see
  already-extracted item summaries (not full documents), keeping them fast and
  cheap.
- Swap `GEMINI_MODEL` in `.env` to use a different Gemini model if needed.
