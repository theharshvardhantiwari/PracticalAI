const HISTORY_KEY = "practicalai_history_v1";
const SESSION_UPLOAD_KEY = "practicalai_current_upload";
const SESSION_SOLUTIONS_KEY = "practicalai_current_solutions";

export async function checkHealth() {
  const res = await fetch("/api/health");
  if (!res.ok) {
    throw new Error("Backend service is unavailable.");
  }
  return res.json();
}

export async function uploadAssignment(file, subject, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    if (subject) {
      formData.append("subject", subject);
    }

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          reject(new Error(data.detail || "Failed to process uploaded file."));
        }
      } catch {
        reject(new Error("Invalid response from server during upload."));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error. Ensure the PracticalAI backend is running."));
    };

    xhr.send(formData);
  });
}

export async function uploadTextQuestions({ text, subject, title }) {
  const res = await fetch("/api/upload-text", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, subject, title }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || "Failed to process entered questions.");
  }
  return data;
}

export async function solveQuestions({ questions, subject, filename }) {
  const res = await fetch("/api/solve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ questions, subject, filename }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || "Failed to generate AI solutions.");
  }
  return data;
}

export function saveCurrentUpload(uploadData) {
  sessionStorage.setItem(SESSION_UPLOAD_KEY, JSON.stringify(uploadData));
}

export function getCurrentUpload() {
  try {
    const raw = sessionStorage.getItem(SESSION_UPLOAD_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveCurrentSolutions(solutionBundle) {
  sessionStorage.setItem(SESSION_SOLUTIONS_KEY, JSON.stringify(solutionBundle));
}

export function getCurrentSolutions() {
  try {
    const raw = sessionStorage.getItem(SESSION_SOLUTIONS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveToHistory(entry) {
  const existing = getHistory();
  const updated = [entry, ...existing.filter((item) => item.id !== entry.id)].slice(0, 30);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  return updated;
}

export function deleteHistoryItem(id) {
  const updated = getHistory().filter((item) => item.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  return updated;
}
