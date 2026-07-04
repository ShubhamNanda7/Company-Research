"use client";

import { useEffect, useRef, useState } from "react";
import ProgressTrail from "./ProgressTrail";
import ReportCard from "./ReportCard";
import SealMark from "./SealMark";
import type { ResearchResult } from "@/lib/types";

type Message =
  | { id: string; role: "user"; type: "text"; content: string }
  | { id: string; role: "assistant"; type: "progress"; activeIndex: number }
  | { id: string; role: "assistant"; type: "report"; data: ResearchResult }
  | { id: string; role: "assistant"; type: "error"; content: string }
  | { id: string; role: "assistant"; type: "text"; content: string };

interface ModelOption {
  id: string;
  name: string;
}

const SUGGESTIONS = [
  { value: "Stripe", hint: "Payments infrastructure" },
  { value: "https://tesla.com", hint: "Lookup by direct URL" },
  { value: "Notion", hint: "Productivity software" },
];

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="19" x2="12" y2="5" />
      <polyline points="5 12 12 5 19 12" />
    </svg>
  );
}

function SlidersIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="4" y1="6" x2="20" y2="6" />
      <circle cx="14" cy="6" r="2" fill="currentColor" stroke="none" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <circle cx="8" cy="12" r="2" fill="currentColor" stroke="none" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <circle cx="16" cy="18" r="2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [serperKey, setSerperKey] = useState("");
  const [openrouterKey, setOpenrouterKey] = useState("");
  const [model, setModel] = useState("openai/gpt-4o-mini");
  const [models, setModels] = useState<ModelOption[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isEmpty = messages.length === 0;

  useEffect(() => {
    const savedSerper = localStorage.getItem("serperKey");
    const savedOR = localStorage.getItem("openrouterKey");
    const savedModel = localStorage.getItem("model");
    if (savedSerper) setSerperKey(savedSerper);
    if (savedOR) setOpenrouterKey(savedOR);
    if (savedModel) setModel(savedModel);

    fetch("/api/models")
      .then((r) => r.json())
      .then((d) => setModels(d.models || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }, [input]);

  function persistSettings() {
    localStorage.setItem("serperKey", serperKey);
    localStorage.setItem("openrouterKey", openrouterKey);
    localStorage.setItem("model", model);
    setSettingsOpen(false);
  }

  function pickSuggestion(value: string) {
    setInput(value);
    textareaRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    const value = input.trim();
    if (!value || loading) return;

    setInput("");
    const userMsgId = crypto.randomUUID();
    const progressId = crypto.randomUUID();

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", type: "text", content: value },
      { id: progressId, role: "assistant", type: "progress", activeIndex: 0 },
    ]);
    setLoading(true);

    let stage = 0;
    const stageInterval = setInterval(() => {
      stage = Math.min(stage + 1, 4);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === progressId && m.type === "progress" ? { ...m, activeIndex: stage } : m
        )
      );
    }, 2200);

    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: value, serperKey, openrouterKey, model }),
      });
      const data = await res.json();
      clearInterval(stageInterval);

      if (!res.ok) {
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== progressId),
          { id: crypto.randomUUID(), role: "assistant", type: "error", content: data.error || "Something went wrong." },
        ]);
      } else {
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== progressId),
          { id: crypto.randomUUID(), role: "assistant", type: "report", data: data as ResearchResult },
        ]);
      }
    } catch (err: any) {
      clearInterval(stageInterval);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== progressId),
        { id: crypto.randomUUID(), role: "assistant", type: "error", content: "Network error — could not reach the research service." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-screen relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="glow-drift absolute -top-24 left-1/4 w-[420px] h-[420px] rounded-full bg-amber/10 blur-[110px]" />
        <div className="glow-drift-slow absolute top-1/3 -right-24 w-[380px] h-[380px] rounded-full bg-teal/10 blur-[110px]" />
      </div>

      {/* Header */}
      <header className="relative z-20 border-b border-border px-4 sm:px-6 py-3 flex items-center justify-between bg-ink/70 backdrop-blur-md sticky top-0">
        <div className="flex items-center gap-2.5">
          <SealMark size={26} />
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-lg text-ivory font-bold tracking-tight">Company Research Assistant</span>
            <span className="text-[10px] tracking-[0.2em] uppercase text-muted hidden sm:inline">
              
            </span>
          </div>
        </div>

        <div className="relative">
          <button
            onClick={() => setSettingsOpen((s) => !s)}
            className={`flex items-center gap-1.5 text-xs font-mono border rounded-lg px-3 py-1.5 transition-colors ${
              settingsOpen
                ? "border-amber text-amber bg-amber/10"
                : "border-border text-muted hover:text-amber hover:border-amber/60"
            }`}
          >
            <SlidersIcon />
            <span className="hidden sm:inline">Settings</span>
          </button>

          {settingsOpen && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setSettingsOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-80 max-w-[85vw] z-30 border border-border bg-panel rounded-xl shadow-2xl shadow-black/40 p-4 fade-up">
                <div className="text-[10px] tracking-[0.2em] uppercase text-amber mb-3">
                  Configuration
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase tracking-wider text-muted">
                      Serper.dev API key
                    </label>
                    <input
                      type="password"
                      value={serperKey}
                      onChange={(e) => setSerperKey(e.target.value)}
                      placeholder="sk_..."
                      className="focus-glow bg-ink border border-border rounded-lg px-2.5 py-1.5 text-xs font-mono text-ivory transition-shadow"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase tracking-wider text-muted">
                      OpenRouter API key
                    </label>
                    <input
                      type="password"
                      value={openrouterKey}
                      onChange={(e) => setOpenrouterKey(e.target.value)}
                      placeholder="sk-or-..."
                      className="focus-glow bg-ink border border-border rounded-lg px-2.5 py-1.5 text-xs font-mono text-ivory transition-shadow"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase tracking-wider text-muted">
                      AI model (OpenRouter)
                    </label>
                    <select
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      className="focus-glow bg-ink border border-border rounded-lg px-2.5 py-1.5 text-xs font-mono text-ivory transition-shadow"
                    >
                      {models.length === 0 && <option value={model}>{model}</option>}
                      {models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  onClick={persistSettings}
                  className="mt-3.5 w-full bg-amber text-ink text-xs font-semibold uppercase tracking-wide px-3 py-2 rounded-lg hover:bg-amber/90 transition-colors"
                >
                  Save
                </button>
                <p className="text-[10px] text-muted mt-2.5 leading-relaxed">
                  Keys are stored only in your browser and sent directly with each request. If the server already has keys configured, these are optional.
                </p>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Body */}
      <div ref={scrollRef} className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        {isEmpty ? (
          <div className="h-full flex flex-col items-center justify-center gap-8 max-w-xl mx-auto text-center">
            <SealMark size={64} spinning />
            <div className="flex flex-col gap-2.5">
              <h1 className="font-display text-2xl sm:text-3xl text-ivory font-semibold tracking-tight">
                Company intelligence, on demand
              </h1>
              <p className="text-sm text-muted leading-relaxed max-w-md mx-auto">
                Give it a company name or a website URL. It crawls the site, checks public sources, maps competitors, and hands you back a downloadable report.
              </p>
            </div>
            <div className="grid sm:grid-cols-3 gap-2.5 w-full">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.value}
                  onClick={() => pickSuggestion(s.value)}
                  className="text-left border border-border bg-panel2 hover:border-amber/60 hover:bg-panel rounded-xl px-3.5 py-3 transition-colors group"
                >
                  <div className="text-sm font-mono text-ivory group-hover:text-amber transition-colors">
                    {s.value}
                  </div>
                  <div className="text-[11px] text-muted mt-0.5">{s.hint}</div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            {messages.map((m) => {
              if (m.role === "user") {
                return (
                  <div key={m.id} className="flex justify-end items-start gap-2.5 fade-up">
                    <div className="bg-teal/15 border border-teal/30 text-ivory rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm max-w-[80%] whitespace-pre-wrap break-words">
                      {m.content}
                    </div>
                    <div className="w-7 h-7 rounded-full bg-teal/20 border border-teal/40 flex items-center justify-center text-[11px] font-semibold text-teal shrink-0 mt-0.5">
                      Y
                    </div>
                  </div>
                );
              }
              if (m.type === "progress") {
                return <ProgressTrail key={m.id} activeIndex={m.activeIndex} />;
              }
              if (m.type === "report") {
                return (
                  <div key={m.id} className="flex gap-3">
                    <SealMark size={28} className="mt-0.5" />
                    <ReportCard data={m.data} />
                  </div>
                );
              }
              if (m.type === "error") {
                return (
                  <div key={m.id} className="flex gap-3 fade-up">
                    <SealMark size={28} className="mt-0.5" />
                    <div className="border border-danger/40 bg-danger/10 text-danger rounded-2xl rounded-tl-sm px-4 py-3 text-sm max-w-xl">
                      {m.content}
                    </div>
                  </div>
                );
              }
              return (
                <div key={m.id} className="flex gap-3 fade-up">
                  <SealMark size={28} className="mt-0.5" />
                  <div className="border border-border bg-panel2 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-ivory/90 max-w-xl">
                    {m.content}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="relative z-20 border-t border-border px-4 sm:px-6 py-4 bg-ink/70 backdrop-blur-md">
        <div className="max-w-2xl mx-auto">
          {!isEmpty && (
            <div className="flex gap-2 mb-2.5 flex-wrap">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.value}
                  onClick={() => pickSuggestion(s.value)}
                  className="text-[10px] font-mono text-muted border border-border rounded-full px-2.5 py-1 hover:border-amber hover:text-amber transition-colors"
                >
                  {s.value}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={handleSubmit} className="flex items-end gap-2 bg-panel border border-border rounded-2xl px-2 py-2 shadow-lg shadow-black/20 focus-within:border-amber/60 transition-colors">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter a company name or website URL…"
              rows={1}
              disabled={loading}
              className="flex-1 resize-none bg-transparent px-2.5 py-1.5 text-sm text-ivory placeholder:text-muted focus:outline-none max-h-40 leading-relaxed"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send"
              className="shrink-0 w-9 h-9 rounded-xl bg-amber text-ink flex items-center justify-center hover:bg-amber/90 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <span className="w-3.5 h-3.5 rounded-full border-2 border-ink/40 border-t-ink animate-spin" />
              ) : (
                <SendIcon />
              )}
            </button>
          </form>
          <p className="text-[10px] text-muted/70 mt-2 text-center">
            Enter to send · Shift + Enter for a new line
          </p>
        </div>
      </div>
    </div>
  );
}
