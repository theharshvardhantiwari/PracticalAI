import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  FileCheck2,
  Sparkles,
  AlertCircle,
  ArrowLeft,
  CheckSquare,
  Square,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  getCurrentUpload,
  solveQuestions,
  saveCurrentSolutions,
  saveToHistory,
} from "@/services/api";

export function ProcessingPage() {
  const navigate = useNavigate();
  const [uploadData, setUploadData] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [showRawText, setShowRawText] = useState(false);
  const [saveHistory, setSaveHistory] = useState(true);
  const [solving, setSolving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const data = getCurrentUpload();
    if (!data) {
      return;
    }
    setUploadData(data);
    const extracted = (data.questions || []).map((q, idx) => ({
      id: idx,
      question_number: q.question_number || idx + 1,
      text: typeof q === "string" ? q : q.text || q.question || "",
    }));
    setQuestions(extracted);
    setSelectedIds(new Set(extracted.map((q) => q.id)));
  }, []);

  if (!uploadData) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <Card className="p-8">
          <h2 className="text-xl font-semibold text-slate-900">No Active Document</h2>
          <p className="mt-2 text-sm text-slate-600">
            Upload a practical assignment file from the dashboard to review extracted questions.
          </p>
          <div className="mt-6">
            <Link to="/dashboard">
              <Button variant="gradient">Go to Dashboard</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const toggleQuestion = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIds.size === questions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(questions.map((q) => q.id)));
    }
  };

  const updateQuestionText = (id, newText) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, text: newText } : q))
    );
  };

  const handleSolve = async () => {
    const chosen = questions.filter((q) => selectedIds.has(q.id) && q.text.trim());
    if (chosen.length === 0) {
      setError("Select at least one non-empty question to solve.");
      return;
    }

    setError("");
    setSolving(true);

    try {
      const response = await solveQuestions({
        questions: chosen.map((q) => ({
          question_number: q.question_number,
          text: q.text.trim(),
        })),
        subject: uploadData.selectedSubject || "Auto-detect",
        filename: uploadData.filename,
      });

      const bundle = {
        id: `assign_${Date.now()}`,
        filename: uploadData.filename,
        subject: uploadData.selectedSubject || "Auto-detect",
        createdAt: new Date().toISOString(),
        questionCount: response.solutions?.length || chosen.length,
        solutions: response.solutions || [],
      };

      saveCurrentSolutions(bundle);
      if (saveHistory) {
        saveToHistory(bundle);
      }

      navigate("/solutions");
    } catch (err) {
      setError(err.message || "AI solution generation failed. Please try again.");
    } finally {
      setSolving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/dashboard"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Upload
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Review Extracted Questions
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify the extracted questions before sending them to Gemini AI for solution generation.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowRawText((prev) => !prev)}
        >
          {showRawText ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {showRawText ? "Hide Raw Text" : "View Raw Text"}
        </Button>
      </div>

      {/* Processing Status Summary */}
      <Card className="mb-6 border-blue-100 bg-gradient-to-r from-blue-50/70 to-purple-50/60">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-blue-600 shadow-xs">
              <FileCheck2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">{uploadData.filename}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <Badge variant="blue">{uploadData.selectedSubject || "Auto-detect"}</Badge>
                <span>•</span>
                <span>{questions.length} question{questions.length === 1 ? "" : "s"} identified</span>
                {uploadData.extraction_method && (
                  <>
                    <span>•</span>
                    <span>Method: {uploadData.extraction_method}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={toggleAll} disabled={solving}>
              {selectedIds.size === questions.length ? "Deselect All" : "Select All"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {showRawText && (
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Extracted Document Text</CardTitle>
            <CardDescription>Full text recovered from the uploaded document.</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
              {uploadData.raw_text || "No raw text available."}
            </pre>
          </CardContent>
        </Card>
      )}

      {/* Question List */}
      <div className="space-y-4">
        {questions.map((q) => {
          const checked = selectedIds.has(q.id);
          return (
            <Card
              key={q.id}
              className={
                checked
                  ? "border-blue-200 shadow-sm transition-all"
                  : "border-slate-200/70 opacity-75 transition-all"
              }
            >
              <CardContent className="p-5">
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => toggleQuestion(q.id)}
                    disabled={solving}
                    className="mt-1 text-blue-600 hover:text-blue-700 cursor-pointer"
                    aria-label={`Toggle question ${q.question_number}`}
                  >
                    {checked ? (
                      <CheckSquare className="h-5 w-5" />
                    ) : (
                      <Square className="h-5 w-5 text-slate-400" />
                    )}
                  </button>

                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="purple">Question {q.question_number}</Badge>
                    </div>
                    <textarea
                      value={q.text}
                      onChange={(e) => updateQuestionText(q.id, e.target.value)}
                      disabled={solving}
                      rows={3}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm leading-relaxed text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Action Footer */}
      <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={saveHistory}
            onChange={(e) => setSaveHistory(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
          />
          Save generated solutions to browser history
        </label>

        <Button
          variant="gradient"
          size="lg"
          onClick={handleSolve}
          disabled={solving || selectedIds.size === 0}
          className="w-full sm:w-auto"
        >
          {solving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating Solutions ({selectedIds.size})...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Solve {selectedIds.size} Selected Question{selectedIds.size === 1 ? "" : "s"}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
