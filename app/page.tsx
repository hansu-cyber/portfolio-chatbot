"use client";

import { useState } from "react";

type ChatMessage = { role: "user" | "bot"; text: string };

type N8nResponse = {
  action?: string;
  reply?: string;
  answer?: string;
  email?: { to?: string; subject?: string; body?: string };
  reminder?: { delaySeconds?: number; delay?: number };
  [key: string]: any;
};

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "bot", text: "Ask me anything. I won't bite. Probably." },
  ]);
  const [loading, setLoading] = useState(false);

  function addUser(text: string) {
    setMessages((m) => [...m, { role: "user", text }]);
  }

  function addBot(text: string) {
    setMessages((m) => [...m, { role: "bot", text }]);
  }

  function normalizeAction(a: any): "reply" | "email" | "reminder" | "unknown" {
    const s = String(a || "").toLowerCase().trim();
    if (s === "reply") return "reply";
    if (s === "email" || s === "send_email" || s === "sendemail") return "email";
    if (s === "reminder" || s === "set_reminder" || s === "setreminder") return "reminder";
    return "unknown";
  }

  function formatBotMessage(data: N8nResponse, fallbackText: string) {
    const action = normalizeAction(data?.action);

    const textFromModel =
      data?.reply ??
      data?.answer ??
      (typeof (data as any) === "string" ? (data as any) : "");

    if (action === "reply") {
      return textFromModel || fallbackText || "OK";
    }

    if (action === "email") {
      const to = data?.email?.to ? ` to ${data.email.to}` : "";
      const subject = data?.email?.subject ? ` (“${data.email.subject}”)` : "";
      return textFromModel || `✅ Email sent${to}${subject}.`;
    }

    if (action === "reminder") {
      const secs =
        typeof data?.reminder?.delaySeconds === "number"
          ? data.reminder.delaySeconds
          : typeof data?.reminder?.delay === "number"
          ? data.reminder.delay
          : undefined;

      const when = typeof secs === "number" ? ` in ${secs}s` : "";
      return textFromModel || `✅ Reminder scheduled${when}. Check your email.`;
    }

    if (textFromModel) return textFromModel;
    return fallbackText || JSON.stringify(data);
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;

    addUser(text);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const raw = await res.text();

      if (!res.ok) {
        addBot(`❌ Server error (${res.status}): ${raw || "Request failed"}`);
        return;
      }

      let data: N8nResponse | null = null;
      try {
        data = raw ? (JSON.parse(raw) as N8nResponse) : {};
      } catch {
        data = null;
      }

      if (!data) {
        addBot(raw || "OK");
        return;
      }

      addBot(formatBotMessage(data, raw));
    } catch (err: any) {
      addBot(`❌ Error: ${err?.message || "Request failed"}`);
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
                className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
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
            suppressHydrationWarning
            className="flex-1 rounded-xl bg-neutral-950 border border-neutral-800 px-4 py-3 text-sm outline-none focus:border-neutral-600"
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") sendMessage();
            }}
            disabled={loading}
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
          If this doesn’t respond: check (1) Next.js <code className="text-neutral-300">/api/chat</code>, (2) ngrok is running, (3) n8n is running, (4) webhook secret matches.
        </p>
      </div>
    </main>
  );
}