import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  X,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Server,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { SUPPORTED_SUBJECTS } from "@/data/subjects";
import { checkHealth, uploadAssignment, saveCurrentUpload } from "@/services/api";
import { cn } from "@/lib/utils";

const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".jpg", ".jpeg", ".png"];
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export function DashboardPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [subject, setSubject] = useState("auto");
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");
  const [backendStatus, setBackendStatus] = useState("checking");

  useEffect(() => {
    let mounted = true;
    checkHealth()
      .then(() => {
        if (mounted) setBackendStatus("online");
      })
      .catch(() => {
        if (mounted) setBackendStatus("offline");
      });
    return () => {
      mounted = false;
    };
  }, []);

  const validateAndSetFile = (file) => {
    setError("");
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!hasValidExt) {
      setError("Unsupported file format. Please upload a PDF, DOCX, JPG, or PNG file.");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError("File exceeds the 15 MB size limit. Please upload a smaller document.");
      return;
    }

    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      setError("Please select an assignment file first.");
      return;
    }

    setError("");
    setUploading(true);
    setUploadProgress(10);

    try {
      const subjectName =
        subject === "auto"
          ? "Auto-detect"
          : SUPPORTED_SUBJECTS.find((s) => s.id === subject)?.name || subject;

      const result = await uploadAssignment(selectedFile, subjectName, (pct) => {
        setUploadProgress(Math.max(10, Math.min(95, pct)));
      });

      setUploadProgress(100);
      saveCurrentUpload({
        ...result,
        selectedSubject: subjectName,
        uploadedAt: new Date().toISOString(),
      });

      navigate("/processing");
    } catch (err) {
      setError(err.message || "Failed to upload and extract questions.");
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const isImage =
    selectedFile && /\.(jpg|jpeg|png)$/i.test(selectedFile.name);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Upload Practical Assignment
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload your lab sheet to extract questions and generate structured AI solutions.
          </p>
        </div>

        <Badge
          variant={backendStatus === "online" ? "emerald" : backendStatus === "offline" ? "amber" : "secondary"}
          className="w-fit px-3 py-1"
        >
          <Server className="h-3.5 w-3.5" />
          {backendStatus === "online"
            ? "API Connected"
            : backendStatus === "offline"
            ? "Backend Offline"
            : "Checking API..."}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Upload Card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Assignment Document</CardTitle>
            <CardDescription>
              Supported formats: PDF, DOCX, JPG, and PNG (max 15 MB). Documents are processed in
              memory and never saved permanently without consent.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Dropzone */}
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => !uploading && fileInputRef.current?.click()}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors",
                dragActive
                  ? "border-blue-500 bg-blue-50/70"
                  : "border-slate-200 bg-slate-50/60 hover:border-blue-400 hover:bg-slate-50",
                uploading && "pointer-events-none opacity-60"
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.jpg,.jpeg,.png"
                className="hidden"
                onChange={(e) => validateAndSetFile(e.target.files?.[0])}
              />
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600/10 to-purple-600/10 text-blue-600">
                <UploadCloud className="h-7 w-7" />
              </div>
              <p className="mt-4 text-sm font-semibold text-slate-900">
                Drag &amp; drop your assignment file here, or{" "}
                <span className="text-blue-600 underline">browse</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                PDF, DOCX, JPG, PNG up to 15 MB
              </p>
            </div>

            {/* Selected File Preview */}
            {selectedFile && (
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    {isImage ? (
                      <ImageIcon className="h-5 w-5" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                {!uploading && (
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    aria-label="Remove file"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}

            {/* Subject Selector */}
            <div className="space-y-2">
              <label
                htmlFor="subject-select"
                className="block text-sm font-medium text-slate-700"
              >
                Subject / Domain
              </label>
              <select
                id="subject-select"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                disabled={uploading}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-xs focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                <option value="auto">Auto-detect Subject from Questions</option>
                {SUPPORTED_SUBJECTS.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Progress Bar */}
            {uploading && (
              <div className="space-y-2 rounded-xl bg-slate-50 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>Uploading &amp; extracting questions...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} />
              </div>
            )}

            {/* Error Alert */}
            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end">
              <Button
                variant="gradient"
                size="lg"
                onClick={handleUploadSubmit}
                disabled={!selectedFile || uploading}
                className="w-full sm:w-auto"
              >
                <Sparkles className="h-4 w-4" />
                {uploading ? "Processing Document..." : "Generate Solutions"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Sidebar Tips */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Extraction Tips</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-600">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>Numbered questions (Q1, 1., Aim:) are automatically detected and grouped.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" />
                <span>For scanned PDFs or photos, ensure text is sharp and well-lit for OCR.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>You can review and edit extracted questions before running AI generation.</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-100 bg-gradient-to-br from-blue-50/70 to-purple-50/70">
            <CardHeader>
              <CardTitle className="text-base">Privacy First</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-slate-600">
                Uploaded files are processed in-memory to extract text and are not permanently
                stored on the server.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
