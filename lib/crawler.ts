import * as cheerio from "cheerio";
import type { CrawledPage, CrawlResult } from "./types";

const RELEVANT_KEYWORDS = [
  "about",
  "product",
  "service",
  "solution",
  "contact",
  "pricing",
  "plans",
  "company",
];

const SKIP_KEYWORDS = [
  "login",
  "signin",
  "sign-in",
  "log-in",
  "signup",
  "sign-up",
  "register",
  "cart",
  "checkout",
  "account",
  "privacy",
  "terms",
  "cookie",
  "career",
  "jobs",
  "blog/",
  "wp-admin",
  ".pdf",
  ".jpg",
  ".png",
  ".zip",
  "mailto:",
  "tel:",
  "javascript:",
];

const MAX_PAGES = 6;
const PAGE_TIMEOUT_MS = 8000;
const MAX_TEXT_PER_PAGE = 2500;
const USER_AGENT =
  "Mozilla/5.0 (compatible; CompanyResearchBot/1.0; +https://example.com/bot)";

async function fetchHtml(url: string): Promise<string> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), PAGE_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      signal: controller.signal,
      redirect: "follow",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      throw new Error("Not an HTML page");
    }
    return await res.text();
  } finally {
    clearTimeout(id);
  }
}

function extractPageContent(html: string, url: string): CrawledPage {
  const $ = cheerio.load(html);
  $("script, style, noscript, svg, iframe").remove();

  const title = $("title").first().text().trim() || url;
  const metaDesc =
    $('meta[name="description"]').attr("content")?.trim() || "";

  const headings: string[] = [];
  $("h1, h2, h3").each((_, el) => {
    const t = $(el).text().trim();
    if (t) headings.push(t);
  });

  const paragraphs: string[] = [];
  $("p, li").each((_, el) => {
    const t = $(el).text().trim().replace(/\s+/g, " ");
    if (t && t.length > 20) paragraphs.push(t);
  });

  const bodyText = [metaDesc, ...headings, ...paragraphs]
    .join("\n")
    .slice(0, MAX_TEXT_PER_PAGE);

  return { url, title, text: bodyText };
}

function isSameOrigin(base: URL, candidate: URL): boolean {
  return base.hostname.replace(/^www\./, "") === candidate.hostname.replace(/^www\./, "");
}

function shouldSkip(path: string): boolean {
  const lower = path.toLowerCase();
  return SKIP_KEYWORDS.some((k) => lower.includes(k));
}

function isRelevantLink(path: string): boolean {
  const lower = path.toLowerCase();
  return RELEVANT_KEYWORDS.some((k) => lower.includes(k));
}

function discoverLinks(html: string, baseUrl: URL): string[] {
  const $ = cheerio.load(html);
  const found = new Set<string>();

  $("a[href]").each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    try {
      const abs = new URL(href, baseUrl);
      abs.hash = "";
      abs.search = "";
      if (!isSameOrigin(baseUrl, abs)) return;
      if (shouldSkip(abs.pathname)) return;
      if (!isRelevantLink(abs.pathname)) return;
      found.add(abs.toString());
    } catch {
      // ignore malformed hrefs
    }
  });

  return Array.from(found);
}

/**
 * Crawls a company website: homepage + up to MAX_PAGES-1 relevant subpages
 * (about/products/services/solutions/contact/pricing). Ignores duplicates,
 * login pages, and irrelevant pages.
 */
export async function crawlWebsite(baseUrlStr: string): Promise<CrawlResult> {
  const baseUrl = new URL(baseUrlStr);
  const pages: CrawledPage[] = [];
  const visited = new Set<string>();

  let homeHtml: string;
  try {
    homeHtml = await fetchHtml(baseUrl.toString());
  } catch (err) {
    throw new Error(
      `Could not reach ${baseUrl.hostname}. The site may be blocking automated requests or is unreachable.`
    );
  }

  const homePage = extractPageContent(homeHtml, baseUrl.toString());
  pages.push(homePage);
  visited.add(baseUrl.toString());

  const links = discoverLinks(homeHtml, baseUrl).filter((l) => !visited.has(l));

  for (const link of links) {
    if (pages.length >= MAX_PAGES) break;
    if (visited.has(link)) continue;
    visited.add(link);
    try {
      const html = await fetchHtml(link);
      pages.push(extractPageContent(html, link));
    } catch {
      // Skip pages that fail to load - don't let one bad page break the crawl
      continue;
    }
  }

  const combinedText = pages
    .map((p) => `--- PAGE: ${p.url} ---\nTitle: ${p.title}\n${p.text}`)
    .join("\n\n")
    .slice(0, 9000);

  return { pages, combinedText, siteTitle: homePage.title };
}
