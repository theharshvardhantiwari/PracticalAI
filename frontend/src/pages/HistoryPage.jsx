import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { History, Calendar, FileText, Trash2, ArrowRight, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getHistory, deleteHistoryItem, saveCurrentSolutions } from "@/services/api";

export function HistoryPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);

  useEffect(() => {
    setItems(getHistory());
  }, []);

  const handleView = (entry) => {
    saveCurrentSolutions(entry);
    navigate("/solutions");
  };

  const handleDelete = (id) => {
    const updated = deleteHistoryItem(id);
    setItems(updated);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Assignment History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Revisit your previously solved practical assignments stored in this browser.
          </p>
        </div>

        <Link to="/dashboard">
          <Button variant="gradient" size="sm">
            <Upload className="h-4 w-4" />
            New Assignment
          </Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <History className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-slate-900">No History Yet</h3>
          <p className="mt-1 text-sm text-slate-600">
            Solved assignments will appear here when you choose to save them.
          </p>
          <div className="mt-6">
            <Link to="/dashboard">
              <Button variant="outline">Upload First Assignment</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((entry) => (
            <Card key={entry.id} className="transition-shadow hover:shadow-md">
              <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {entry.filename || "Untitled Assignment"}
                      </h3>
                      <Badge variant="purple">{entry.subject || "General"}</Badge>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(entry.createdAt).toLocaleString()}
                      </span>
                      <span>
                        {entry.questionCount} question{entry.questionCount === 1 ? "" : "s"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(entry.id)}
                    aria-label="Delete assignment from history"
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleView(entry)}>
                    View Solutions
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
