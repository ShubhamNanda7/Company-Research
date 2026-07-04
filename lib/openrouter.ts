import type { CompanyInfo, Competitor } from "./types";

const OPENROUTER_CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_MODELS_URL = "https://openrouter.ai/api/v1/models";

export interface OpenRouterModel {
  id: string;
  name: string;
  context_length?: number;
}

export async function listOpenRouterModels(): Promise<OpenRouterModel[]> {
  const res = await fetch(OPENROUTER_MODELS_URL, {
    headers: { Accept: "application/json" },
    next: { revalidate: 3600 },
  });
  if (!res.ok) throw new Error("Failed to fetch OpenRouter model list");
  const json = await res.json();
  return (json.data || []).map((m: any) => ({
    id: m.id,
    name: m.name || m.id,
    context_length: m.context_length,
  }));
}

const SYSTEM_PROMPT = `You are a meticulous B2B company research analyst. You will be given raw crawled website content and public search snippets about a company. Your job is to produce a structured intelligence brief.

Respond with ONLY a single valid JSON object (no markdown fences, no commentary, no preamble) matching exactly this shape:

{
  "companyName": string,
  "phone": string | null,
  "address": string | null,
  "summary": string,
  "products": string[],
  "painPoints": string[],
  "competitors": [{ "name": string, "website": string }]
}

Rules:
- "summary" is a concise 3-5 sentence overview of what the company does, its market position, and target customers.
- "products" is a list of the company's actual products/services as named on their site (3-8 items).
- "painPoints" are AI-inferred business pain points or challenges this company likely faces or helps solve for its customers (3-6 items, be specific and analytical, not generic).
- "competitors" must be REAL, named companies operating in the same country/industry with similar products/services. Give their best-known official website domain (e.g. "https://example.com"). Provide 3-6 competitors.
- If phone or address cannot be confidently determined from the provided content, use null. Do not invent contact details.
- Base every claim only on the provided content and snippets. Do not fabricate facts.
- Output must be strictly valid JSON parseable by JSON.parse. No trailing commas.`;

interface AnalysisInput {
  companyNameHint: string;
  website: string;
  crawledText: string;
  companyInfoSnippets: string;
  competitorSnippets: string;
}

function extractJson(raw: string): string {
  let cleaned = raw.trim();
  cleaned = cleaned.replace(/^```json\s*/i, "").replace(/^```\s*/i, "");
  cleaned = cleaned.replace(/```\s*$/i, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("AI response did not contain a JSON object");
  }
  return cleaned.slice(start, end + 1);
}

export async function analyzeCompany(
  apiKey: string,
  model: string,
  input: AnalysisInput
): Promise<{ company: CompanyInfo; competitors: Competitor[] }> {
  const userPrompt = `Company (best guess name): ${input.companyNameHint}
Website: ${input.website}

=== CRAWLED WEBSITE CONTENT ===
${input.crawledText || "(no content could be crawled)"}

=== PUBLIC SEARCH SNIPPETS: CONTACT / GENERAL INFO ===
${input.companyInfoSnippets || "(none found)"}

=== PUBLIC SEARCH SNIPPETS: COMPETITOR CANDIDATES ===
${input.competitorSnippets || "(none found)"}

Produce the JSON intelligence brief now.`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  let res: Response;
  try {
    res = await fetch(OPENROUTER_CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://company-research-assistant.app",
        "X-Title": "Company Research Assistant",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.3,
      }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `OpenRouter request failed (${res.status}). ${body.slice(0, 200)}`
    );
  }

  const json = await res.json();
  const content: string | undefined = json?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("OpenRouter returned an empty response");
  }

  let parsed: any;
  try {
    parsed = JSON.parse(extractJson(content));
  } catch (err) {
    throw new Error(
      "AI returned a response that could not be parsed as JSON. Try a different model."
    );
  }

  const company: CompanyInfo = {
    companyName: parsed.companyName || input.companyNameHint,
    website: input.website,
    phone: parsed.phone ?? null,
    address: parsed.address ?? null,
    summary: parsed.summary || "",
    products: Array.isArray(parsed.products) ? parsed.products : [],
    painPoints: Array.isArray(parsed.painPoints) ? parsed.painPoints : [],
  };

  const competitors: Competitor[] = Array.isArray(parsed.competitors)
    ? parsed.competitors
        .filter((c: any) => c && c.name)
        .map((c: any) => ({
          name: c.name,
          website: c.website || "",
        }))
    : [];

  return { company, competitors };
}
