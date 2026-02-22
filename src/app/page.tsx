"use client";

import { useState } from "react";

export default function Home() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function ask() {
    setLoading(true);
    setError("");
    setAnswer("");

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, fileName: "doc.txt" }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.error ? `${data.error}` : "Request failed");
        return;
      }

      setAnswer(data.answer || "(no answer returned)");
    } catch (e: any) {
      setError(e?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 800, margin: "40px auto", padding: 16, fontFamily: "Arial" }}>
      <h1 style={{ fontSize: 24, fontWeight: 700 }}>Next.js + OpenRouter (Simple RAG)</h1>
      <p style={{ color: "#555" }}>
        This reads <code>/public/docs/doc.txt</code> and answers using OpenRouter.
      </p>

      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask something like: What are Saturday support hours?"
          style={{ flex: 1, padding: 10, border: "1px solid #ccc", borderRadius: 8 }}
        />
        <button
          onClick={ask}
          disabled={loading || !question.trim()}
          style={{
            padding: "10px 14px",
            borderRadius: 8,
            border: "1px solid #ccc",
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Asking..." : "Ask"}
        </button>
      </div>

      {error && (
        <div style={{ marginTop: 16, padding: 12, background: "#ffe6e6", borderRadius: 8 }}>
          <b>Error:</b> {error}
        </div>
      )}

      {answer && (
        <div style={{ marginTop: 16, padding: 12, background: "#f4f4f4", borderRadius: 8 }}>
          <b>Answer:</b>
          <div style={{ whiteSpace: "pre-wrap", marginTop: 8 }}>{answer}</div>
        </div>
      )}

      <div style={{ marginTop: 20, color: "#666", fontSize: 13 }}>
        Try: <i>“When can I get a full refund?”</i> or <i>“What is Priority 1 response time?”</i>
      </div>
    </main>
  );
}