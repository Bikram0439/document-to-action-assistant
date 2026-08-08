import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getProject, uploadDocuments, analyzeProject } from "../api/api.js";
import FlowStepper from "../components/FlowStepper.jsx";

const TYPE_HINTS = [
  "Meeting Notes",
  "Requirement Draft",
  "Implementation Notes",
  "Project Update",
  "Decision Record",
];

export default function UploadPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function refresh() {
    const p = await getProject(id);
    setProject(p);
  }

  useEffect(() => {
    refresh();
  }, [id]);

  const slotsLeft = project ? 3 - project.documents.length : 3;

  function handleFileSelect(e) {
    const files = Array.from(e.target.files).slice(0, slotsLeft);
    setPendingFiles(files);
  }

  async function handleUpload() {
    if (pendingFiles.length === 0) return;
    setUploading(true);
    setError("");
    try {
      await uploadDocuments(id, pendingFiles);
      setPendingFiles([]);
      await refresh();
    } catch (err) {
      setError(err?.response?.data?.error || err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleAnalyze() {
    setAnalyzing(true);
    setError("");
    try {
      await analyzeProject(id);
      navigate(`/projects/${id}/review`);
    } catch (err) {
      setError(err?.response?.data?.error || err.message);
    } finally {
      setAnalyzing(false);
    }
  }

  if (!project) return <p className="text-sm text-slate-400">Loading...</p>;

  return (
    <div>
      <FlowStepper current="Upload" />
      <h1 className="text-2xl font-semibold mb-1">{project.name}</h1>
      <p className="text-slate-500 text-sm mb-6">
        Upload up to 3 documents ({TYPE_HINTS.join(", ")}). Supported formats: PDF, DOCX, TXT, Markdown.
      </p>

      <div className="bg-white border border-slate-200 rounded-xl p-5 mb-6">
        <h2 className="font-medium mb-3">Uploaded documents ({project.documents.length}/3)</h2>
        {project.documents.length === 0 && (
          <p className="text-sm text-slate-400 mb-3">No documents uploaded yet.</p>
        )}
        <ul className="flex flex-col gap-2 mb-4">
          {project.documents.map((d) => (
            <li
              key={d._id}
              className="flex items-center justify-between border border-slate-100 rounded-lg px-3 py-2 text-sm"
            >
              <span>{d.originalName}</span>
              <span className="text-xs text-slate-400 uppercase">{d.fileType}</span>
            </li>
          ))}
        </ul>

        {slotsLeft > 0 && (
          <div className="flex flex-col gap-2">
            <input
              type="file"
              multiple
              accept=".pdf,.docx,.txt,.md"
              onChange={handleFileSelect}
              className="text-sm"
            />
            {pendingFiles.length > 0 && (
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="self-start bg-slate-800 hover:bg-slate-900 text-white text-sm rounded-lg px-4 py-2 disabled:opacity-50"
              >
                {uploading ? "Uploading..." : `Upload ${pendingFiles.length} file(s)`}
              </button>
            )}
          </div>
        )}
        {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
      </div>

      <button
        onClick={handleAnalyze}
        disabled={project.documents.length === 0 || analyzing}
        className="bg-brand-500 hover:bg-brand-600 text-white font-medium rounded-lg px-5 py-2.5 disabled:opacity-50"
      >
        {analyzing ? "Running AI analysis..." : "Run AI Analysis \u2192"}
      </button>
    </div>
  );
}
