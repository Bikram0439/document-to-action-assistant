import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getProject, getProjectItems, updateItem, deleteItem, saveProjectSummary, analyzeProject } from "../api/api.js";
import FlowStepper from "../components/FlowStepper.jsx";
import ExtractedItemCard from "../components/ExtractedItemCard.jsx";

const CATEGORY_META = {
  fact: { title: "Confirmed Facts", hint: "Explicitly stated and confirmed in the documents." },
  decision: { title: "Decisions", hint: "Choices that have already been made." },
  assumption: { title: "Assumptions", hint: "Implied or hedged - not confirmed." },
  risk: { title: "Risks", hint: "Possible problems, stated or clearly implied." },
  open_question: { title: "Open Questions", hint: "Unclear or unanswered items - including AI-suggested gaps." },
  action_item: { title: "Action Items", hint: "Suggested tasks. AI never assigns these automatically." },
};

export default function ReviewPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [reanalyzing, setReanalyzing] = useState(false);
  const navigate = useNavigate();

  async function refresh() {
    const [p, i] = await Promise.all([getProject(id), getProjectItems(id)]);
    setProject(p);
    setItems(i);
  }

  useEffect(() => {
    refresh();
  }, [id]);

  async function handleUpdate(itemId, patch) {
    await updateItem(itemId, patch);
    refresh();
  }

  async function handleDelete(itemId) {
    await deleteItem(itemId);
    refresh();
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    try {
      await saveProjectSummary(id);
      navigate(`/projects/${id}/summary`);
    } catch (err) {
      setError(err?.response?.data?.error || err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleReanalyze() {
    setReanalyzing(true);
    setError("");
    try {
      await analyzeProject(id);
      await refresh();
    } catch (err) {
      setError(err?.response?.data?.error || err.message);
    } finally {
      setReanalyzing(false);
    }
  }

  if (!project || !items) return <p className="text-sm text-slate-400">Loading...</p>;

  const conflictCount = Object.values(items).flat().filter((i) => i.conflictGroup).length;

  return (
    <div>
      <FlowStepper current="Review" />
      <div className="flex items-start justify-between mb-4">
        <div>
          <h1 className="text-2xl font-semibold">{project.name}</h1>
          <p className="text-sm text-slate-500">
            {project.documents.length} document(s) analyzed
            {conflictCount > 0 && (
              <span className="text-red-600"> &middot; {conflictCount} item(s) in conflict</span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleReanalyze}
            disabled={reanalyzing}
            className="text-sm border border-slate-300 rounded-lg px-3 py-2 hover:bg-slate-50 disabled:opacity-50"
          >
            {reanalyzing ? "Re-running..." : "Re-run AI Analysis"}
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="text-sm bg-brand-500 hover:bg-brand-600 text-white rounded-lg px-4 py-2 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Project Summary"}
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

      <p className="text-xs text-slate-400 mb-6">
        Nothing is saved until you click <span className="font-medium">Save Project Summary</span>.
        The AI proposes items below; approve, edit, reject, or classify each one.
      </p>

      <div className="flex flex-col gap-8">
        {Object.entries(CATEGORY_META).map(([cat, meta]) => (
          <section key={cat}>
            <h2 className="font-semibold text-slate-800">{meta.title}</h2>
            <p className="text-xs text-slate-400 mb-3">{meta.hint}</p>
            {items[cat]?.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {items[cat].map((item) => (
                  <ExtractedItemCard key={item._id} item={item} onUpdate={handleUpdate} onDelete={handleDelete} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-300">Nothing here yet.</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
