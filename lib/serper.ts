const SERPER_URL = "https://google.serper.dev/search";

export interface SerperOrganicResult {
  title: string;
  link: string;
  snippet?: string;
}

export interface SerperResponse {
  organic?: SerperOrganicResult[];
  knowledgeGraph?: {
    title?: string;
    website?: string;
    description?: string;
    attributes?: Record<string, string>;
  };
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 10000
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(id);
  }
}

export async function serperSearch(
  query: string,
  apiKey: string
): Promise<SerperResponse> {
  const res = await fetchWithTimeout(SERPER_URL, {
    method: "POST",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ q: query, num: 8 }),
  });

  if (!res.ok) {
    throw new Error(
      `Serper search failed (${res.status}). Check that your Serper.dev API key is valid.`
    );
  }

  return (await res.json()) as SerperResponse;
}

const BLOCKED_DOMAINS = [
  "wikipedia.org",
  "linkedin.com",
  "facebook.com",
  "twitter.com",
  "x.com",
  "instagram.com",
  "youtube.com",
  "crunchbase.com",
  "glassdoor.com",
  "indeed.com",
  "bloomberg.com",
  "reddit.com",
];

export function extractDomain(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Given a company name, find its most likely official website using Serper.
 */
export async function findOfficialWebsite(
  companyName: string,
  apiKey: string
): Promise<{ website: string; raw: SerperResponse }> {
  const data = await serperSearch(`${companyName} official website`, apiKey);

  if (data.knowledgeGraph?.website) {
    return { website: data.knowledgeGraph.website, raw: data };
  }

  const candidate = (data.organic || []).find((r) => {
    const domain = extractDomain(r.link);
    return !BLOCKED_DOMAINS.some((b) => domain.includes(b));
  });

  if (!candidate) {
    throw new Error(
      `Could not determine an official website for "${companyName}". Try entering the website URL directly instead.`
    );
  }

  const url = new URL(candidate.link);
  return { website: `${url.protocol}//${url.hostname}`, raw: data };
}

/**
 * Collects supporting public search snippets (contact info + general info).
 */
export async function searchCompanyInfo(
  companyName: string,
  apiKey: string
): Promise<string> {
  try {
    const data = await serperSearch(
      `${companyName} phone number address contact headquarters`,
      apiKey
    );
    const parts: string[] = [];
    if (data.knowledgeGraph) {
      const kg = data.knowledgeGraph;
      if (kg.description) parts.push(`Knowledge graph: ${kg.description}`);
      if (kg.attributes) {
        for (const [k, v] of Object.entries(kg.attributes)) {
          parts.push(`${k}: ${v}`);
        }
      }
    }
    for (const r of data.organic || []) {
      parts.push(`${r.title} — ${r.snippet ?? ""}`);
    }
    return parts.join("\n").slice(0, 3000);
  } catch {
    return "";
  }
}

/**
 * Finds candidate competitors via search snippets (AI will refine/validate this list).
 */
export async function searchCompetitors(
  companyName: string,
  industryHint: string,
  apiKey: string
): Promise<string> {
  try {
    const data = await serperSearch(
      `${companyName} competitors alternatives ${industryHint}`.trim(),
      apiKey
    );
    const parts: string[] = [];
    for (const r of data.organic || []) {
      parts.push(`${r.title} (${extractDomain(r.link)}) — ${r.snippet ?? ""}`);
    }
    return parts.join("\n").slice(0, 3000);
  } catch {
    return "";
  }
}
