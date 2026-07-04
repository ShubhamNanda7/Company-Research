"use client";

import { useState } from "react";
import type { ResearchResult } from "@/lib/types";

const AVATAR_HUES = ["#E8A93B", "#3FB6A8", "#D9614F", "#8A6A2C", "#6B9BD1"];

function initialsFor(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function hueFor(name: string) {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return AVATAR_HUES[sum % AVATAR_HUES.length];
}

function StatChip({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-2 border border-border bg-ink/40 rounded-lg px-3 py-1.5">
      <span className="text-[9px] tracking-[0.15em] uppercase text-muted">{label}</span>
      <span className="text-xs font-mono text-ivory">{value}</span>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mt-5 mb-2">
      <span className="text-[10px] tracking-[0.2em] uppercase text-amber">{children}</span>
      <span className="flex-1 h-px bg-border" />
    </div>
  );
}

export default function ReportCard({ data }: { data: ResearchResult }) {
  const { company, competitors, modelUsed } = data;
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function handleDownload() {
    setDownloading(true);
    setDownloadError(null);
    try {
      const res = await fetch("/api/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to generate PDF");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${company.companyName.replace(/[^a-z0-9]+/gi, "-")}-report.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setDownloadError(err.message || "Failed to generate PDF");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="relative flex-1 border border-border bg-panel rounded-2xl p-5 sm:p-6 fade-up max-w-2xl shadow-xl shadow-black/20">
      {/* Stamp */}
      <div className="absolute -top-2.5 right-4 sm:right-6 bg-amber text-ink text-[9px] font-bold tracking-[0.15em] uppercase px-2.5 py-1 rounded-full rotate-2 shadow-md shadow-black/30">
        Analysis Complete
      </div>

      <div className="text-[10px] tracking-[0.2em] uppercase text-muted mb-1">
        Company Intelligence Report
      </div>
      <h2 className="font-display text-2xl text-ivory font-medium mb-1">{company.companyName}</h2>
      <a
        href={company.website}
        target="_blank"
        rel="noopener noreferrer"
        className="text-teal text-sm font-mono hover:underline"
      >
        {company.website}
      </a>

      <div className="flex flex-wrap gap-2 mt-4">
        <StatChip label="Phone" value={company.phone} />
        <StatChip label="Address" value={company.address} />
      </div>

      <SectionLabel>Summary</SectionLabel>
      <p className="text-sm text-ivory/90 leading-relaxed">{company.summary}</p>

      <SectionLabel>Products / Services</SectionLabel>
      <ul className="flex flex-col gap-1.5">
        {company.products.map((p, i) => (
          <li key={i} className="text-sm text-ivory/90 flex gap-2">
            <span className="text-teal">›</span>
            {p}
          </li>
        ))}
      </ul>

      <SectionLabel>AI-Generated Pain Points</SectionLabel>
      <ul className="flex flex-col gap-1.5">
        {company.painPoints.map((p, i) => (
          <li key={i} className="text-sm text-ivory/90 flex gap-2">
            <span className="text-amber">!</span>
            {p}
          </li>
        ))}
      </ul>

      <SectionLabel>Competitors</SectionLabel>
      <div className="grid sm:grid-cols-2 gap-2">
        {competitors.map((c, i) => (
          <div
            key={i}
            className="flex items-center gap-3 border border-border/70 bg-ink/30 rounded-xl px-3 py-2.5"
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0"
              style={{
                backgroundColor: `${hueFor(c.name)}22`,
                color: hueFor(c.name),
                border: `1px solid ${hueFor(c.name)}55`,
              }}
            >
              {initialsFor(c.name) || "?"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-ivory text-sm font-medium truncate">{c.name}</div>
              {c.website ? (
                <a
                  href={c.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-teal font-mono text-[11px] hover:underline block truncate"
                >
                  {c.website.replace(/^https?:\/\//, "")}
                </a>
              ) : (
                <span className="text-muted text-[11px] italic">unknown</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
        <span className="text-[10px] font-mono text-muted">model: {modelUsed}</span>
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="flex items-center gap-1.5 bg-amber text-ink text-xs font-semibold tracking-wide uppercase px-4 py-2 rounded-lg hover:bg-amber/90 disabled:opacity-50 transition-colors"
        >
          {downloading ? (
            <>
              <span className="w-3 h-3 rounded-full border-2 border-ink/40 border-t-ink animate-spin" />
              Preparing PDF
            </>
          ) : (
            "Download PDF"
          )}
        </button>
      </div>
      {downloadError && <p className="text-danger text-xs mt-2">{downloadError}</p>}
    </div>
  );
}
