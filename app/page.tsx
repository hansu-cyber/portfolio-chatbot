"use client";

import { useState } from "react";

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<
    { role: "user" | "bot"; text: string }[]
  >([{ role: "bot", text: "Ask me anything. I won't bite. Probably." }]);

  const [loading, setLoading] = useState(false);

  const WEBHOOK_URL = "http://localhost:5678/webhook/chat";

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;

    setMessages((m) => [...m, { role: "user", text }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const data = await res.json().catch(() => ({}));

      // Your n8n currently returns something like:
      // { action: "reply", answer: "How can I assist you today?" }
      // or { action:"reply", reply:"..." }
      const botText =
        data?.answer ??
        data?.reply ??
        (typeof data === "string" ? data : JSON.stringify(data));

      setMessages((m) => [...m, { role: "bot", text: botText }]);
    } catch (err: any) {
      setMessages((m) => [
        ...m,
        { role: "bot", text: `Error: ${err?.message || "Request failed"}` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl bg-neutral-900/60 border border-neutral-800 rounded-2xl shadow-xl p-6">
        <h1 className="text-2xl font-semibold mb-4">
          Portfolio Chatbot <span className="text-neutral-400">→ n8n</span>
        </h1>

        <div className="h-[420px] overflow-y-auto rounded-xl bg-neutral-950/60 border border-neutral-800 p-4 space-y-3">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-neutral-200 text-neutral-900"
                    : "bg-neutral-800 text-neutral-100"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex gap-2">
          <input
            className="flex-1 rounded-xl bg-neutral-950 border border-neutral-800 px-4 py-3 text-sm outline-none focus:border-neutral-600"
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") sendMessage();
            }}
          />
          <button
            className="rounded-xl px-4 py-3 text-sm font-medium bg-neutral-200 text-neutral-900 hover:bg-white disabled:opacity-50"
            onClick={sendMessage}
            disabled={loading}
          >
            {loading ? "Sending..." : "Send"}
          </button>
        </div>

        <p className="mt-3 text-xs text-neutral-400">
          If this doesn’t respond, your webhook URL is wrong or n8n isn’t published.
        </p>
      </div>
    </main>
  );
}
