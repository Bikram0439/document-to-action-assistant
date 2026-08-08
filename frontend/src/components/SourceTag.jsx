export default function SourceTag({ source }) {
  if (!source) return null;
  return (
    <div className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-md px-2 py-1 mt-1">
      <span className="font-medium text-slate-600">Source:</span> {source.documentName} &middot;{" "}
      {source.sectionLabel}
      {source.quote && (
        <span className="italic text-slate-400"> &mdash; &ldquo;{source.quote}&rdquo;</span>
      )}
    </div>
  );
}
