"use client";

import SealMark from "./SealMark";

const STAGES = [
  { key: "search", label: "Locating official source" },
  { key: "crawl", label: "Crawling site pages" },
  { key: "info", label: "Gathering public records" },
  { key: "analyze", label: "AI analysis in progress" },
  { key: "competitors", label: "Mapping competitors" },
];

export default function ProgressTrail({ activeIndex }: { activeIndex: number }) {
  return (
    <div className="flex gap-3 max-w-xl">
      <SealMark size={28} spinning className="mt-0.5" />
      <div className="flex-1 border border-border bg-panel2 rounded-xl px-4 py-3.5 fade-up">
        <div className="text-[10px] tracking-[0.2em] text-amber uppercase mb-3">
          Case File · Processing
        </div>
        <div className="flex flex-col">
          {STAGES.map((stage, i) => {
            const done = i < activeIndex;
            const active = i === activeIndex;
            const isLast = i === STAGES.length - 1;
            return (
              <div key={stage.key} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={`inline-flex items-center justify-center w-4 h-4 rounded-full border transition-colors ${
                      done
                        ? "bg-teal/20 border-teal text-teal"
                        : active
                        ? "border-amber bg-amber/10"
                        : "border-border bg-transparent"
                    }`}
                  >
                    {done ? (
                      <span className="text-[9px] leading-none">✓</span>
                    ) : (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          active ? "bg-amber pulse-dot" : "bg-border"
                        }`}
                      />
                    )}
                  </span>
                  {!isLast && (
                    <span
                      className={`w-px flex-1 min-h-[16px] grow-line ${
                        done ? "bg-teal/40" : "bg-border"
                      }`}
                    />
                  )}
                </div>
                <span
                  className={`font-mono text-xs pb-3.5 ${
                    done
                      ? "text-muted line-through decoration-teal/40"
                      : active
                      ? "text-ivory"
                      : "text-muted/50"
                  }`}
                >
                  {stage.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
