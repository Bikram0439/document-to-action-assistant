import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createProject, listProjects } from "../api/api.js";

const STATUS_LABEL = {
  uploading: "Uploading",
  analyzing: "Analyzing",
  review: "In review",
  saved: "Saved",
};

export default function HomePage() {
  const [name, setName] = useState("");
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    listProjects().then(setProjects).catch(() => {});
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError("");
    try {
      const project = await createProject(name.trim());
      navigate(`/projects/${project._id}/upload`);
    } catch (err) {
      setError(err?.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <h1 className="text-2xl font-semibold mb-1">Start a new project</h1>
        <p className="text-slate-500 mb-4 text-sm">
          Upload up to 3 project documents (meeting notes, requirement drafts, implementation
          notes, project updates, decision records). AI will extract structured, source-linked
          information for you to review.
        </p>
        <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
          <label className="text-sm font-medium text-slate-700">Project name</label>
          <input
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            placeholder="e.g. Client Portal Revamp"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            disabled={loading}
            className="bg-brand-500 hover:bg-brand-600 text-white text-sm font-medium rounded-lg px-4 py-2 disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create project & upload documents"}
          </button>
        </form>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-3">Existing projects</h2>
        {projects.length === 0 && (
          <p className="text-sm text-slate-400">No projects yet.</p>
        )}
        <ul className="flex flex-col gap-2">
          {projects.map((p) => (
            <li key={p._id}>
              <button
                onClick={() =>
                  navigate(
                    p.status === "saved"
                      ? `/projects/${p._id}/summary`
                      : p.status === "uploading"
                      ? `/projects/${p._id}/upload`
                      : `/projects/${p._id}/review`
                  )
                }
                className="w-full text-left bg-white border border-slate-200 rounded-lg px-4 py-3 hover:border-brand-500 flex items-center justify-between"
              >
                <span className="font-medium text-slate-800">{p.name}</span>
                <span className="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-600">
                  {STATUS_LABEL[p.status] || p.status}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
