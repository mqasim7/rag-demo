import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

type Body = {
  question: string;
  fileName?: string; // default: doc.txt
};

function safeFileName(name: string) {
  // prevent path traversal
  if (!name || name.includes("..") || name.includes("/") || name.includes("\\")) return null;
  return name;
}

function truncate(str: string, maxChars: number) {
  return str.length <= maxChars ? str : str.slice(0, maxChars) + "\n\n[...truncated...]";
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Body;
    const question = body?.question?.trim();

    if (!question) {
      return NextResponse.json({ error: "question is required" }, { status: 400 });
    }

    const key = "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";
    if (!key) {
      return NextResponse.json({ error: "Missing OPENROUTER_API_KEY" }, { status: 500 });
    }

    const chosen = safeFileName(body.fileName || "doc.txt") || "doc.txt";
    const docPath = path.join(process.cwd(), "public", chosen);

    let docText = "";
    try {
      docText = await fs.readFile(docPath, "utf8");
    } catch {
      return NextResponse.json(
        { error: `Document not found: /public/${chosen}` },
        { status: 404 }
      );
    }

    const context = truncate(docText, 20_000);

    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost:3000",
        "X-Title": process.env.OPENROUTER_APP_NAME || "NextJS RAG Demo",
      },
      body: JSON.stringify({
        model: "deepseek/deepseek-r1-0528:free",
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              "Answer using ONLY the document context provided. If the answer is not in the document, say: 'I don’t know based on the document.'",
          },
          {
            role: "user",
            content:
              `Document context:\n---\n${context}\n---\n\n` +
              `Question: ${question}\n\n` +
              `Return a short, direct answer.`,
          },
        ],
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        { error: "OpenRouter error", details: data },
        { status: res.status }
      );
    }

    const answer = data?.choices?.[0]?.message?.content ?? "";

    return NextResponse.json({ answer, usedFile: chosen });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Server error", details: err?.message || String(err) },
      { status: 500 }
    );
  }
}