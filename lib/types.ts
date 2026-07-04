export interface Competitor {
  name: string;
  website: string;
}

export interface CompanyInfo {
  companyName: string;
  website: string;
  phone: string | null;
  address: string | null;
  summary: string;
  products: string[];
  painPoints: string[];
}

export interface ResearchResult {
  company: CompanyInfo;
  competitors: Competitor[];
  sources: string[];
  modelUsed: string;
}

export interface ResearchRequestBody {
  input: string;
  serperKey?: string;
  openrouterKey?: string;
  model?: string;
}

export interface CrawledPage {
  url: string;
  title: string;
  text: string;
}

export interface CrawlResult {
  pages: CrawledPage[];
  combinedText: string;
  siteTitle: string;
}
