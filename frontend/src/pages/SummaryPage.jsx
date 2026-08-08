import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getProjectSummary } from "../api/api.js";
import FlowStepper from "../components/FlowStepper.jsx";
import SourceTag from "../components/SourceTag.jsx";

const SECTIONS = [
  { key: "facts", title: "Confirmed Facts" },
  { key: "decisions", title: "Decisions" },
  { key: "assumptions", title: "Assumptions" },
  { key: "risks", title: "Risks" },
  { key: "openQuestions", title: "Open Questions" },
  { key: "actionItems", title: "Approved Action Items" },
];

export default function SummaryPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getProjectSummary(id)
      .then(setProject)
      .catch((err) => setError(err?.response?.data?.error || err.message));
  }, [id]);

  if (error) {
    return (
      <div>
        <p className="text-sm text-red-600 mb-3">{error}</p>
        <Link to={`/projects/${id}/review`} className="text-sm text-brand-600 underline">
          Go back to review
        </Link>
      </div>
    );
  }

  if (!project) return <p className="text-sm text-slate-400">Loading...</p>;

  const summary = project.savedSummary;

  return (
    <div>
      <FlowStepper current="Summary" />
      <h1 className="text-2xl font-semibold mb-1">{project.name}</h1>
      <p className="text-sm text-slate-500 mb-6">
        Saved {new Date(summary.savedAt).toLocaleString()} &middot; reviewed project action summary
      </p>

      <div className="flex flex-col gap-8">
        {SECTIONS.map(({ key, title }) => (
          <section key={key}>
            <h2 className="font-semibold text-slate-800 mb-3">{title}</h2>
            {summary[key]?.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {summary[key].map((item) => (
                  <div key={item._id} className="border border-slate-200 rounded-lg p-3 bg-white">
                    <p className="text-sm text-slate-800">{item.text}</p>
                    {item.userClassification && (
                      <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded-full bg-brand-50 text-brand-700">
                        {item.userClassification}
                      </span>
                    )}
                    {item.sources?.[0] && <SourceTag source={item.sources[0]} />}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-300">None saved.</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
