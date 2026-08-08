const STEPS = ["Upload", "AI Analysis", "Conflicts", "Review", "Knowledge Base", "Summary"];

export default function FlowStepper({ current }) {
  const currentIdx = STEPS.indexOf(current);
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-2 mb-6 text-xs">
      {STEPS.map((step, idx) => (
        <div key={step} className="flex items-center gap-1 shrink-0">
          <span
            className={`px-2.5 py-1 rounded-full whitespace-nowrap ${
              idx === currentIdx
                ? "bg-brand-500 text-white font-medium"
                : idx < currentIdx
                ? "bg-brand-100 text-brand-700"
                : "bg-slate-100 text-slate-400"
            }`}
          >
            {step}
          </span>
          {idx < STEPS.length - 1 && <span className="text-slate-300">&rarr;</span>}
        </div>
      ))}
    </div>
  );
}
