import { NextRequest, NextResponse } from "next/server";
import {
  findOfficialWebsite,
  searchCompanyInfo,
  searchCompetitors,
  extractDomain,
} from "@/lib/serper";
import { crawlWebsite } from "@/lib/crawler";
import { analyzeCompany } from "@/lib/openrouter";
import type { ResearchRequestBody, ResearchResult } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

function looksLikeUrl(input: string): boolean {
  const trimmed = input.trim();
  if (/^https?:\/\//i.test(trimmed)) return true;
  // bare domain like "stripe.com" with no spaces
  if (!/\s/.test(trimmed) && /\.[a-z]{2,}$/i.test(trimmed)) return true;
  return false;
}

function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  const u = new URL(withProtocol);
  return `${u.protocol}//${u.hostname}`;
}

export async function POST(req: NextRequest) {
  try {
    const body: ResearchRequestBody = await req.json();
    const input = (body.input || "").trim();

    if (!input) {
      return NextResponse.json(
        { error: "Please provide a company name or website URL." },
        { status: 400 }
      );
    }

    const serperKey = process.env.SERPER_API_KEY || body.serperKey;
    const openrouterKey = process.env.OPENROUTER_API_KEY || body.openrouterKey;
    const model = body.model || "openai/gpt-4o-mini";

    if (!serperKey) {
      return NextResponse.json(
        {
          error:
            "Missing Serper.dev API key. Add it in Settings or set SERPER_API_KEY on the server.",
        },
        { status: 400 }
      );
    }
    if (!openrouterKey) {
      return NextResponse.json(
        {
          error:
            "Missing OpenRouter API key. Add it in Settings or set OPENROUTER_API_KEY on the server.",
        },
        { status: 400 }
      );
    }

    // Step 1: resolve official website
    let website: string;
    let companyNameHint: string;

    if (looksLikeUrl(input)) {
      website = normalizeUrl(input);
      companyNameHint = extractDomain(website).split(".")[0];
    } else {
      try {
        const result = await findOfficialWebsite(input, serperKey);
        website = normalizeUrl(result.website);
        companyNameHint = input;
      } catch (err: any) {
        return NextResponse.json(
          { error: err.message || "Could not find the company's website." },
          { status: 404 }
        );
      }
    }

    // Step 2: crawl website + Step 3: gather public search info (parallel)
    const [crawlResultSettled, companyInfoSnippets, competitorSnippets] =
      await Promise.allSettled([
        crawlWebsite(website),
        searchCompanyInfo(companyNameHint, serperKey),
        searchCompetitors(companyNameHint, "", serperKey),
      ]).then(async (results) => {
        const crawl = results[0];
        const info =
          results[1].status === "fulfilled" ? results[1].value : "";
        const comp =
          results[2].status === "fulfilled" ? results[2].value : "";
        return [crawl, info, comp] as const;
      });

    let crawledText = "";
    let sources: string[] = [website];

    if (crawlResultSettled.status === "fulfilled") {
      crawledText = crawlResultSettled.value.combinedText;
      sources = crawlResultSettled.value.pages.map((p) => p.url);
      if (crawlResultSettled.value.siteTitle) {
        companyNameHint = crawlResultSettled.value.siteTitle
          .split(/[-|–]/)[0]
          .trim();
      }
    }
    // If crawling failed entirely, we still proceed using search snippets only.

    // Step 4: AI analysis via OpenRouter
    let analysis;
    try {
      analysis = await analyzeCompany(openrouterKey, model, {
        companyNameHint,
        website,
        crawledText,
        companyInfoSnippets,
        competitorSnippets,
      });
    } catch (err: any) {
      return NextResponse.json(
        { error: err.message || "AI analysis failed. Please try again." },
        { status: 502 }
      );
    }

    const result: ResearchResult = {
      company: analysis.company,
      competitors: analysis.competitors,
      sources,
      modelUsed: model,
    };

    return NextResponse.json(result);
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: err.message || "Unexpected server error." },
      { status: 500 }
    );
  }
}
