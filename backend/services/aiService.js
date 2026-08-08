const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";

/**
 * Returns the Gemini API endpoint.
 */
function geminiUrl() {
    return `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
}

/**
 * Calls Gemini and expects a JSON response.
 *
 * The API key is read from backend/.env:
 *
 * GEMINI_API_KEY=your_key_here
 */
async function callGeminiJSON(prompt) {
    const key = process.env.GEMINI_API_KEY;

    if (!key) {
        throw new Error(
            "GEMINI_API_KEY is not set. Add it to backend/.env before running analysis."
        );
    }

    const res = await fetch(geminiUrl(), {
        method: "POST",

        headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key,
        },

        body: JSON.stringify({
            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            text: prompt,
                        },
                    ],
                },
            ],

            generationConfig: {
                responseMimeType: "application/json",
            },
        }),
    });

    if (!res.ok) {
        const errText = await res.text();

        throw new Error(
            `Gemini API error (${res.status}): ${errText}`
        );
    }

    const data = await res.json();

    const text =
        data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || "")
            .join("") || "";

    if (!text) {
        throw new Error(
            `Gemini returned an empty response: ${JSON.stringify(data).slice(
                0,
                1000
            )}`
        );
    }

    // Remove markdown code fences if Gemini accidentally returns them.
    const cleaned = text
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

    try {
        return JSON.parse(cleaned);
    } catch (err) {
        throw new Error(
            `Failed to parse AI response as JSON: ${err.message}\nRaw: ${cleaned.slice(
                0,
                1000
            )}`
        );
    }
}

/**
 * Step 2 + 3:
 * Classify document type and extract structured items.
 *
 * Every extracted item must contain:
 * - category
 * - text
 * - confidence
 * - sectionId
 * - quote
 */
async function analyzeDocument(document) {
    const sectionsBlock = document.sections
        .map(
            (s) =>
                `[${s.sectionId}] (${s.label}):\n${s.text}`
        )
        .join("\n\n---\n\n");

    const prompt = `
You are an assistant that reads ONE project document and extracts structured,
source-linked information.

Be conservative:
- Only extract information that the document actually supports.
- Never invent information.
- Do not use outside knowledge.
- Every extracted item must be traceable to a real document section.

DOCUMENT NAME:
${document.originalName}

DOCUMENT SECTIONS:
Each section has a sectionId. You MUST use one of these exact sectionIds
when citing an extracted item.

${sectionsBlock}

Return ONLY valid JSON.
Do not return markdown.
Do not return commentary.
Do not wrap the JSON in code fences.

The JSON MUST match exactly this structure:

{
  "documentType": "Meeting Notes" | "Requirement Draft" | "Implementation Notes" | "Project Update" | "Decision Record" | "Unknown",
  "documentTypeConfidence": number between 0 and 1,
  "documentTypeReasoning": "one short sentence",
  "items": [
    {
      "category": "fact" | "decision" | "assumption" | "risk" | "open_question" | "action_item",
      "text": "the extracted statement, written clearly and standalone",
      "confidence": number between 0 and 1,
      "sectionId": "must exactly match one sectionId provided above",
      "quote": "short verbatim excerpt from that section, maximum approximately 15 words"
    }
  ]
}

RULES:

1. FACT

Use "fact" when something is explicitly stated as true or confirmed.

Examples:
- A confirmed date.
- A confirmed requirement.
- A confirmed technology.
- A confirmed project status.

Do NOT treat assumptions as facts.

2. DECISION

Use "decision" when an explicit choice has been made.

Examples:
- "We will use MongoDB."
- "The team decided to launch on Friday."
- "React was selected for the frontend."

3. ASSUMPTION

Use "assumption" when something is uncertain, implied, estimated, or based on an assumption.

Examples:
- "We assume the API will be ready."
- "The feature will probably be completed next week."
- "This might require additional storage."

4. RISK

Use "risk" for a stated or clearly implied possible problem.

Examples:
- Security concerns.
- Delays.
- Missing resources.
- Dependency problems.
- Performance concerns.

5. OPEN QUESTION

Use "open_question" when something is explicitly unclear, unanswered, or requires clarification.

6. ACTION ITEM

Use "action_item" only when the document actually describes work that needs to be done.

Do NOT invent action items.

For example:

"John will prepare the API documentation."

can be an action item.

But:

"The API documentation exists."

is not an action item.

7. SOURCE LINKING

Every item MUST include:

- A valid sectionId.
- A short supporting quote.

The sectionId MUST exactly match one of the sectionIds provided above.

8. QUOTES

The quote must be a short verbatim excerpt from the selected section.

Do not invent quotes.

Keep quotes to approximately 15 words or fewer.

9. SECTION CONSISTENCY

Do not merge information from multiple sections into one item's source.

If a statement draws on multiple sections, select the most specific section.

10. NO PADDING

If nothing fits a category, simply omit items from that category.

Do not create items just to fill the response.

11. CONFIDENCE

Confidence should represent how strongly the document supports the extracted item.

Use approximately:

1.0 = explicitly stated and confirmed
0.8-0.9 = strongly supported
0.5-0.7 = somewhat uncertain
0.1-0.4 = weak inference

Pure speculation should generally not be extracted.

12. DOCUMENT TYPE

Choose the best matching document type:

- Meeting Notes
- Requirement Draft
- Implementation Notes
- Project Update
- Decision Record
- Unknown
`;

    const result = await callGeminiJSON(prompt);

    // Defensive validation.
    if (!result || typeof result !== "object") {
        throw new Error("Gemini returned an invalid document analysis.");
    }

    if (!Array.isArray(result.items)) {
        result.items = [];
    }

    return result;
}

/**
 * Step 5:
 * Detect repeated/conflicting statements across documents.
 */
async function detectConflicts(itemsSummary) {
    const prompt = `
You are reviewing extracted project items from multiple documents.

Your task is to identify genuine CONFLICTS.

A conflict occurs when two or more items make incompatible claims
about the SAME specific subject.

Examples:

- One document says the deadline is June 10.
- Another document says the deadline is June 20.

This is a conflict.

Another example:

- One document says MongoDB will be used.
- Another says PostgreSQL will be used.

This is a conflict.

However, related information is NOT automatically a conflict.

For example:

- One document says authentication is required.
- Another says authentication will use JWT.

These are related but not contradictory.

ITEMS:

${JSON.stringify(itemsSummary, null, 2)}

Return ONLY valid JSON.
Do not return markdown.
Do not return commentary.

Return exactly:

{
  "conflictGroups": [
    {
      "groupId": "short-slug-like-deadline-mismatch-1",
      "subject": "short phrase describing the conflicting subject",
      "itemIds": ["id1", "id2"],
      "explanation": "one sentence explaining the conflict"
    }
  ]
}

RULES:

1. Only include genuine contradictions.

2. Do not mark related information as conflicting.

3. Each conflict group must contain at least two item IDs.

4. The item IDs must come from the supplied items.

5. Keep the explanation short and clear.

6. If there are no conflicts, return:

{
  "conflictGroups": []
}
`;

    const result = await callGeminiJSON(prompt);

    if (!result || !Array.isArray(result.conflictGroups)) {
        return [];
    }

    return result.conflictGroups;
}

/**
 * Step 8:
 * Suggest missing questions/actions based on extracted information
 * and organizational knowledge-base rules.
 */
async function suggestMissingItems(itemsSummary, matchedKbRules) {
    const prompt = `
You are a careful project manager reviewing extracted project information.

Your task is to identify important GAPS in the project information.

Look for:

1. Important unanswered questions.
2. Missing action items.
3. Missing information required by organizational standards.
4. Decisions that appear to have no follow-up action.
5. Risks that may require clarification.

Do NOT invent unrelated questions or actions.

EXTRACTED ITEMS:

${JSON.stringify(itemsSummary, null, 2)}

RELEVANT ORGANIZATIONAL STANDARDS:

${JSON.stringify(matchedKbRules, null, 2)}

Return ONLY valid JSON.
Do not return markdown.
Do not return commentary.

Return exactly:

{
  "suggestedOpenQuestions": [
    "short question"
  ],
  "suggestedActionItemsToConsider": [
    "short suggested action, phrased as a suggestion rather than a command"
  ]
}

RULES:

1. Maximum 5 suggested open questions.

2. Maximum 5 suggested action items.

3. Do not repeat questions or actions already present in the extracted items.

4. Suggestions must be clearly motivated by the supplied project information.

5. Do not invent information that is not supported by the project material.

6. If there are no meaningful gaps, return empty arrays.

Example:

{
  "suggestedOpenQuestions": [],
  "suggestedActionItemsToConsider": []
}
`;

    const result = await callGeminiJSON(
        prompt
    );

    return {
        suggestedOpenQuestions:
            Array.isArray(result?.suggestedOpenQuestions)
                ? result.suggestedOpenQuestions
                : [],

        suggestedActionItemsToConsider:
            Array.isArray(result?.suggestedActionItemsToConsider)
                ? result.suggestedActionItemsToConsider
                : [],
    };
}

module.exports = {
    analyzeDocument,
    detectConflicts,
    suggestMissingItems,
};