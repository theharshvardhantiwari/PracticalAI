import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Upload,
  FileSearch,
  Sparkles,
  Code2,
  CheckCircle2,
  BookOpen,
  Cpu,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SUPPORTED_SUBJECTS } from "@/data/subjects";

const FEATURES = [
  {
    icon: FileSearch,
    title: "Multi-Format Extraction & OCR",
    description:
      "Upload lab manuals and practical sheets in PDF, DOCX, JPG, or PNG. Scanned pages are handled with OCR.",
  },
  {
    icon: Sparkles,
    title: "Structured AI Understanding",
    description:
      "Automatically identifies question type, subject domain, and whether the task needs code, math, or workflow steps.",
  },
  {
    icon: Code2,
    title: "Lab-Ready Code & Workflows",
    description:
      "Receive complete Python, SQL, OpenCV, or Orange Data Mining widget workflows with required libraries and setup steps.",
  },
  {
    icon: ShieldCheck,
    title: "Honest Assumptions & Gaps",
    description:
      "Explicitly flags missing datasets, input images, or parameters instead of fabricating experimental results.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Upload Your Assignment",
    description:
      "Drag and drop your practical assignment PDF, Word document, or screenshot and select the subject.",
  },
  {
    step: "02",
    title: "Review Extracted Questions",
    description:
      "Verify the numbered questions extracted from your document and choose which ones to solve.",
  },
  {
    step: "03",
    title: "Explore Structured Solutions",
    description:
      "Navigate each question with dedicated tabs for explanation, step-by-step code, expected output, and concepts.",
  },
];

export function LandingPage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
        <div className="pointer-events-none absolute inset-x-0 -top-40 -z-0 flex justify-center overflow-hidden blur-3xl">
          <div className="h-72 w-[42rem] rounded-full bg-gradient-to-tr from-blue-100 via-purple-100 to-indigo-100 opacity-70" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="blue" className="mb-5 px-3 py-1 text-xs font-semibold">
              Built for B.Tech &amp; Computer Science Students
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Your Practical Assignments,{" "}
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Solved Smarter.
              </span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-slate-600">
              Upload your practical lab sheets in PDF, DOCX, or image format. PracticalAI extracts
              every question, understands its technical requirements, and generates clear
              explanations, complete source code, and lab execution instructions.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/dashboard">
                <Button variant="gradient" size="lg" className="w-full sm:w-auto">
                  <Upload className="h-4 w-4" />
                  Upload Assignment
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  See How It Works
                </Button>
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-blue-600" />
                PDF, DOCX, JPG &amp; PNG
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-purple-600" />
                Question Review Before Solving
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-blue-600" />
                8 Core CS &amp; Data Domains
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Overview */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Designed for Real Lab Practicals
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Not a generic chat box. PracticalAI structures every answer the way engineering lab
            manuals and viva evaluations expect.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title} className="transition-shadow hover:shadow-md">
                <CardHeader>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-slate-200/80 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              How PracticalAI Works
            </h2>
            <p className="mt-3 text-base text-slate-600">
              From raw assignment file to structured, copy-ready lab solutions in three steps.
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200/80 bg-slate-50/60 p-6"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-sm font-bold text-white shadow-xs">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Supported Subjects */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
              <BookOpen className="h-4 w-4" />
              Supported Subjects
            </div>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Built for Your Core Lab Curriculum
            </h2>
          </div>
          <Link to="/dashboard">
            <Button variant="outline">
              Start Solving
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SUPPORTED_SUBJECTS.map((subject) => (
            <Card key={subject.id} className="transition-all hover:border-blue-200 hover:shadow-md">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant={subject.color}>{subject.shortName}</Badge>
                  <Cpu className="h-4 w-4 text-slate-400" />
                </div>
                <CardTitle className="mt-3 text-base">{subject.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm leading-relaxed text-slate-600">
                  {subject.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
