import { useState } from "react";
import SourceTag from "./SourceTag.jsx";

const CONFIDENCE_LABEL = (c) => {
  if (c === undefined || c === null) return null;
  if (c >= 0.75) return { label: "\u2705 Fact-like (AI confident)", cls: "bg-emerald-50 text-emerald-700" };
  if (c >= 0.4) return { label: "\u26a0 Partially confirmed", cls: "bg-amber-50 text-amber-700" };
  return { label: "\u26a0 Assumption (AI inference)", cls: "bg-amber-50 text-amber-700" };
};

const CLASSIFICATION_OPTIONS = [
  { value: "fact", label: "Mark as Fact" },
  { value: "assumption", label: "Mark as Assumption" },
  { value: "unresolved", label: "Mark as Unresolved" },
];

export default function ExtractedItemCard({ item, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState(item.text);
  const [resolutionNote, setResolutionNote] = useState(item.conflictResolution || "");

  const confidence = CONFIDENCE_LABEL(item.aiConfidence);
  const isActionItem = item.category === "action_item";

  function saveEdit() {
    onUpdate(item._id, { text: draftText, status: "edited" });
    setEditing(false);
  }

  return (
    <div
      className={`border rounded-lg p-3 bg-white ${
        item.conflictGroup ? "border-red-300" : "border-slate-200"
      }`}
    >
      {item.isAiSuggestedMissingItem && (
        <span className="inline-block mb-1 text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600">
          AI-suggested gap &mdash; not from a document
        </span>
      )}

      {editing ? (
        <div className="flex flex-col gap-2">
          <textarea
            className="border border-slate-300 rounded-md p-2 text-sm w-full"
            rows={2}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
          />
          <div className="flex gap-2">
            <button onClick={saveEdit} className="text-xs bg-brand-500 text-white rounded px-3 py-1">
              Save
            </button>
            <button
              onClick={() => {
                setDraftText(item.text);
                setEditing(false);
              }}
              className="text-xs bg-slate-100 rounded px-3 py-1"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-800">{item.text}</p>
      )}

      <div className="flex flex-wrap gap-2 mt-2">
        {confidence && (
          <span className={`text-xs px-2 py-0.5 rounded-full ${confidence.cls}`}>{confidence.label}</span>
        )}
        {item.userClassification && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-brand-50 text-brand-700">
            User: {item.userClassification}
          </span>
        )}
        <span
          className={`text-xs px-2 py-0.5 rounded-full ${
            item.status === "approved"
              ? "bg-emerald-100 text-emerald-700"
              : item.status === "rejected"
              ? "bg-red-100 text-red-600"
              : item.status === "edited"
              ? "bg-blue-50 text-blue-600"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {item.status}
        </span>
      </div>

      {item.sources?.[0] && <SourceTag source={item.sources[0]} />}

      {item.conflictGroup && (
        <div className="mt-2 bg-red-50 border border-red-200 rounded-md p-2">
          <p className="text-xs font-medium text-red-700">
            &#9888; Conflict detected{item.conflictExplanation ? `: ${item.conflictExplanation}` : ""}
          </p>
          <input
            className="mt-1 w-full text-xs border border-red-200 rounded px-2 py-1"
            placeholder="Explain how this was resolved..."
            value={resolutionNote}
            onChange={(e) => setResolutionNote(e.target.value)}
            onBlur={() => onUpdate(item._id, { conflictResolution: resolutionNote })}
          />
        </div>
      )}

      <div className="flex flex-wrap gap-2 mt-3">
        {!editing && (
          <button onClick={() => setEditing(true)} className="text-xs border border-slate-300 rounded px-2 py-1 hover:bg-slate-50">
            Edit
          </button>
        )}

        {isActionItem ? (
          <>
            <button
              onClick={() => onUpdate(item._id, { actionItemState: "approved", status: "approved" })}
              className="text-xs border border-emerald-300 text-emerald-700 rounded px-2 py-1 hover:bg-emerald-50"
            >
              Approve action
            </button>
            <button
              onClick={() => onUpdate(item._id, { actionItemState: "rejected", status: "rejected" })}
              className="text-xs border border-red-300 text-red-600 rounded px-2 py-1 hover:bg-red-50"
            >
              Reject action
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => onUpdate(item._id, { status: "approved" })}
              className="text-xs border border-emerald-300 text-emerald-700 rounded px-2 py-1 hover:bg-emerald-50"
            >
              Approve
            </button>
            <button
              onClick={() => onUpdate(item._id, { status: "rejected" })}
              className="text-xs border border-red-300 text-red-600 rounded px-2 py-1 hover:bg-red-50"
            >
              Reject
            </button>
          </>
        )}

        <select
          className="text-xs border border-slate-300 rounded px-2 py-1"
          value={item.userClassification || ""}
          onChange={(e) => onUpdate(item._id, { userClassification: e.target.value || null })}
        >
          <option value="">Classify...</option>
          {CLASSIFICATION_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <button
          onClick={() => onDelete(item._id)}
          className="text-xs text-slate-400 hover:text-red-500 ml-auto"
        >
          Remove
        </button>
      </div>
    </div>
  );
}
