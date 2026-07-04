import { NextResponse } from "next/server";
import { listOpenRouterModels } from "@/lib/openrouter";

export const runtime = "nodejs";

const FALLBACK_MODELS = [
  { id: "openai/gpt-4o-mini", name: "OpenAI: GPT-4o mini" },
  { id: "openai/gpt-4o", name: "OpenAI: GPT-4o" },
  { id: "anthropic/claude-3.5-sonnet", name: "Anthropic: Claude 3.5 Sonnet" },
  { id: "anthropic/claude-3-haiku", name: "Anthropic: Claude 3 Haiku" },
  { id: "google/gemini-flash-1.5", name: "Google: Gemini 1.5 Flash" },
  { id: "meta-llama/llama-3.1-70b-instruct", name: "Meta: Llama 3.1 70B" },
];

export async function GET() {
  try {
    const models = await listOpenRouterModels();
    if (!models.length) throw new Error("empty");
    // Keep the list manageable and relevant - sort alphabetically
    const sorted = models.sort((a, b) => a.name.localeCompare(b.name));
    return NextResponse.json({ models: sorted });
  } catch {
    return NextResponse.json({ models: FALLBACK_MODELS });
  }
}
