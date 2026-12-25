import React from "react";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <span className="text-base font-bold text-slate-900">
                Practical<span className="text-blue-600">AI</span>
              </span>
              <p className="text-xs text-slate-500">
                AI-Powered Practical Assignment Solver for B.Tech &amp; CS Students
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
            <Link to="/" className="hover:text-slate-900">
              Home
            </Link>
            <Link to="/dashboard" className="hover:text-slate-900">
              Dashboard
            </Link>
            <Link to="/solutions" className="hover:text-slate-900">
              Solutions
            </Link>
            <Link to="/history" className="hover:text-slate-900">
              History
            </Link>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 text-xs text-slate-400">
          PracticalAI generates structured academic explanations and code guidance. Always verify results and run code in your local lab environment.
        </div>
      </div>
    </footer>
  );
}
