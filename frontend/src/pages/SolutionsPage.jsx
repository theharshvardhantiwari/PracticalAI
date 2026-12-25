import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  BookOpen,
  Terminal,
  Lightbulb,
  AlertTriangle,
  ListChecks,
  Package,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { getCurrentSolutions } from "@/services/api";
import { cn } from "@/lib/utils";

export function SolutionsPage() {
  const [bundle, setBundle] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const data = getCurrentSolutions();
    if (data && Array.isArray(data.solutions) && data.solutions.length > 0) {
      setBundle(data);
    }
  }, []);

  if (!bundle) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <Card className="p-8">
          <h2 className="text-xl font-semibold text-slate-900">No Solutions Loaded</h2>
          <p className="mt-2 text-sm text-slate-600">
            Upload a practical assignment or open a previous session from History to view
            structured solutions.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/dashboard">
              <Button variant="gradient">
                <Upload className="h-4 w-4" />
                Upload Assignment
              </Button>
            </Link>
            <Link to="/history">
              <Button variant="outline">View History</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const solutions = bundle.solutions;
  const current = solutions[activeIndex] || solutions[0];

  const handleCopyCode = async () => {
    if (!current?.code) return;
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const renderListOrText = (val) => {
    if (!val) return null;
    if (Array.isArray(val)) {
      if (val.length === 0) return null;
      return (
        <ul className="space-y-2">
          {val.map((item, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    }
    return <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{val}</p>;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="blue">{bundle.subject}</Badge>
            <span className="text-xs text-slate-500">{bundle.filename}</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Assignment Solutions
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            disabled={activeIndex === 0}
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>
          <span className="px-2 text-xs font-medium text-slate-600">
            {activeIndex + 1} / {solutions.length}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveIndex((i) => Math.min(solutions.length - 1, i + 1))}
            disabled={activeIndex === solutions.length - 1}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Question Navigation Sidebar */}
        <aside className="lg:col-span-1">
          <Card className="sticky top-24">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                Questions ({solutions.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {solutions.map((sol, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={cn(
                      "w-full rounded-xl px-3 py-2.5 text-left text-sm transition-colors cursor-pointer",
                      isActive
                        ? "bg-blue-50 font-semibold text-blue-700"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span>Question {sol.question_number ?? idx + 1}</span>
                      {sol.question_type && (
                        <span className="ml-2 truncate text-[11px] font-normal text-slate-400">
                          {sol.question_type}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs font-normal text-slate-500">
                      {sol.original_question}
                    </p>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </aside>

        {/* Main Solution View */}
        <div className="space-y-6 lg:col-span-3">
          {/* Original Question Card */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="purple">
                  Question {current.question_number ?? activeIndex + 1}
                </Badge>
                {current.question_type && (
                  <Badge variant="outline">{current.question_type}</Badge>
                )}
              </div>
              <CardTitle className="mt-3 text-lg leading-relaxed text-slate-900">
                {current.original_question}
              </CardTitle>
            </CardHeader>
          </Card>

          {/* Separate Sections for Explanation, Code, and Output */}
          <Card>
            <CardContent className="p-6">
              <Tabs defaultValue="explanation">
                <TabsList>
                  <TabsTrigger value="explanation">
                    <BookOpen className="h-4 w-4" />
                    Explanation &amp; Steps
                  </TabsTrigger>
                  <TabsTrigger value="code">
                    <Code2 className="h-4 w-4" />
                    Source Code
                  </TabsTrigger>
                  <TabsTrigger value="output">
                    <Terminal className="h-4 w-4" />
                    Expected Output
                  </TabsTrigger>
                </TabsList>

                {/* Explanation & Step-by-Step Solution */}
                <TabsContent value="explanation" className="space-y-6">
                  <div>
                    <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Lightbulb className="h-4 w-4 text-blue-600" />
                      Simple Explanation
                    </h4>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {current.explanation || "No explanation provided."}
                    </p>
                  </div>

                  {current.solution_steps && current.solution_steps.length > 0 && (
                    <div className="border-t border-slate-100 pt-5">
                      <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <ListChecks className="h-4 w-4 text-purple-600" />
                        Step-by-Step Solution
                      </h4>
                      <ol className="space-y-2.5">
                        {current.solution_steps.map((step, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-700"
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                              {i + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </TabsContent>

                {/* Code Section */}
                <TabsContent value="code" className="space-y-4">
                  {current.code ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500">
                          Implementation Code
                        </span>
                        <Button variant="outline" size="sm" onClick={handleCopyCode}>
                          {copied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy Code
                            </>
                          )}
                        </Button>
                      </div>
                      <pre className="overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-slate-100">
                        <code>{current.code}</code>
                      </pre>
                    </>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                      This question does not require source code (e.g., theory or workflow-based).
                    </div>
                  )}
                </TabsContent>

                {/* Expected Output Section */}
                <TabsContent value="output">
                  {current.expected_output ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Expected Output / Result
                      </p>
                      <pre className="whitespace-pre-wrap text-xs leading-relaxed text-slate-800">
                        {current.expected_output}
                      </pre>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                      No console or experimental output applies to this question.
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Practical Implementation Instructions, Concepts & Assumptions */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Important Concepts */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Important Concepts</CardTitle>
              </CardHeader>
              <CardContent>
                {renderListOrText(current.important_concepts) || (
                  <p className="text-sm text-slate-500">No specific concepts listed.</p>
                )}
              </CardContent>
            </Card>

            {/* Practical Implementation Instructions / Required Libraries */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Package className="h-4 w-4 text-blue-600" />
                  Practical Setup &amp; Libraries
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {current.required_libraries && current.required_libraries.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {current.required_libraries.map((lib, i) => (
                      <Badge key={i} variant="blue">
                        {lib}
                      </Badge>
                    ))}
                  </div>
                )}
                {current.practical_instructions ? (
                  renderListOrText(current.practical_instructions)
                ) : (
                  <p className="text-sm text-slate-600">
                    Install the listed libraries in your Python/lab environment and execute the
                    provided script or workflow steps locally.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Assumptions / Missing Information */}
          {current.assumptions &&
            ((Array.isArray(current.assumptions) && current.assumptions.length > 0) ||
              (typeof current.assumptions === "string" && current.assumptions.trim() !== "")) && (
              <Card className="border-amber-200 bg-amber-50/60">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    Assumptions &amp; Missing Information
                  </CardTitle>
                </CardHeader>
                <CardContent>{renderListOrText(current.assumptions)}</CardContent>
              </Card>
            )}
        </div>
      </div>
    </div>
  );
}
