import { Routes, Route, Link } from "react-router-dom";
import HomePage from "./pages/HomePage.jsx";
import UploadPage from "./pages/UploadPage.jsx";
import ReviewPage from "./pages/ReviewPage.jsx";
import SummaryPage from "./pages/SummaryPage.jsx";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="font-semibold text-slate-800 flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-brand-500 text-white text-sm">
              DA
            </span>
            Document-to-Action Project Assistant
          </Link>
          <span className="text-xs text-slate-400">AI suggests. You decide.</span>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/projects/:id/upload" element={<UploadPage />} />
          <Route path="/projects/:id/review" element={<ReviewPage />} />
          <Route path="/projects/:id/summary" element={<SummaryPage />} />
        </Routes>
      </main>

      <footer className="text-center text-xs text-slate-400 py-4">
        AI never auto-creates or auto-assigns tasks. Every save reflects your review.
      </footer>
    </div>
  );
}
