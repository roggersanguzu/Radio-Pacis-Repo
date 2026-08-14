import { NextResponse } from "next/server";
import {
  getLiveStations,
  getPublishedContent,
  getSiteSettings,
} from "@/lib/content";
import { getWeeklySchedule } from "@/lib/schedule";
import { isLocale, type Locale } from "@/i18n/config";

export const runtime = "nodejs";
type Message = { role: "user" | "assistant"; content: string };
type TavilyResult = { title?: string; url?: string; content?: string };
type TavilyContext = { answer?: string; results: TavilyResult[] };
type CmsItem = { title?: string; excerpt?: string; category?: string };
const fallback: Record<Locale, string> = {
  en: "Live news retrieval is temporarily unavailable. I can still help with Radio Pacis stations, programmes and schedules.",
  sw: "Utafutaji wa habari za moja kwa moja haupatikani kwa sasa. Bado ninaweza kusaidia kuhusu vituo na ratiba za Radio Pacis.",
  ar: "البحث المباشر عن الأخبار غير متاح مؤقتًا. ما زلت أستطيع المساعدة في محطات وجدول راديو باسيس.",
  fr: "La recherche d’actualités en direct est temporairement indisponible. Je peux toujours vous aider avec les stations et programmes de Radio Pacis.",
};
const assistantName = "Anguzu, Radio Pacis AI Assistant";
function clean(value: unknown, max = 1500) {
  return String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}
async function retrieveWorldContext(query: string): Promise<TavilyContext> {
  if (!process.env.TAVILY_API_KEY) return { results: [] };
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: process.env.TAVILY_API_KEY,
      query,
      topic: "news",
      search_depth: "advanced",
      max_results: 5,
      include_answer: "advanced",
    }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`Tavily returned ${response.status}`);
  const data = (await response.json()) as {
    answer?: string;
    results?: TavilyResult[];
  };
  return {
    answer: clean(data.answer, 3000),
    results: (data.results || []).map((item) => ({
      title: clean(item.title, 160),
      url: item.url,
      content: clean(item.content, 500),
    })),
  };
}
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      messages?: Message[];
      locale?: string;
    };
    const locale: Locale =
      body.locale && isLocale(body.locale) ? body.locale : "en";
    const messages = (body.messages || [])
      .filter(
        (message) =>
          ["user", "assistant"].includes(message.role) &&
          clean(message.content),
      )
      .slice(-10)
      .map((message) => ({
        role: message.role,
        content: clean(message.content),
      }));
    const question = [...messages]
      .reverse()
      .find((message) => message.role === "user")?.content;
    if (!question)
      return NextResponse.json(
        { error: "A question is required." },
        { status: 400 },
      );
    const [settings, stations, schedule, rawNews, rawProgrammes] =
      await Promise.all([
        getSiteSettings(),
        getLiveStations(),
        getWeeklySchedule(),
        getPublishedContent("news", 6),
        getPublishedContent("programme", 12),
      ]);
    const news = rawNews as CmsItem[];
    const programmes = rawProgrammes as CmsItem[];
    let world: TavilyContext = { results: [] };
    try {
      world = await retrieveWorldContext(question);
    } catch (error) {
      console.error(
        "Tavily unavailable",
        error instanceof Error ? error.message : error,
      );
    }
    const official = {
      settings: { phone: settings.contactPhone, email: settings.contactEmail },
      stations: stations.map((station) => ({
        frequency: station.frequency,
        location: station.location,
        show: station.show,
      })),
      schedule: schedule.slice(0, 12).map((item) => ({
        day: item.day,
        frequency: item.frequency,
        title: item.title,
        start: item.start,
        end: item.end,
      })),
      news: news.slice(0, 3).map((item) => ({
        title: item.title,
        excerpt: clean(item.excerpt, 120),
      })),
      programmes: programmes
        .slice(0, 5)
        .map((item) => ({ title: item.title, category: item.category })),
    };
    const sources = world.results
      .map((item) => ({ title: item.title || "Source", url: item.url }))
      .filter((item) => item.url);
    const key = process.env.OPENROUTER_API_KEY;
    if (!key)
      return NextResponse.json({
        answer: world.answer || fallback[locale],
        sources,
        mode: world.answer ? "tavily" : "local",
        diagnostic:
          "OPENROUTER_API_KEY is unavailable to the running server. Restart or redeploy after adding it.",
      });
    const prompt = `You are ${assistantName}, an authoritative Radio Pacis Uganda broadcast assistant. The chat interface has already displayed this exact opening: "Hi, I am Anguzu, Radio Pacis AI Assistant. How can I help you today? Ask me about Radio Pacis, our programmes, frequencies, news, Arua, or the world around us." Never use the retired Lugbara greeting and do not repeat the opening unless the user explicitly asks you to introduce yourself. Respond only in ${locale}. Label schedule and station data as OFFICIAL STATION INFORMATION. Label Tavily snippets as GENERAL NEWS CONTEXT. Never merge the two or invent facts. Be precise and cite URLs for general news.\nOFFICIAL STATION CONTEXT:\n${JSON.stringify(official)}\nGENERAL NEWS CONTEXT:\n${JSON.stringify(world)}`;
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "HTTP-Referer":
            process.env.NEXT_PUBLIC_SITE_URL || "https://www.radiopacis.org",
          "X-Title": "Pacis AI",
        },
        body: JSON.stringify({
          model: "openai/gpt-4o-mini",
          messages: [{ role: "system", content: prompt }, ...messages],
          temperature: 0.25,
          max_tokens: 240,
        }),
        signal: AbortSignal.timeout(35_000),
      },
    );
    if (!response.ok) {
      const upstream = clean(await response.text(), 500);
      console.error(
        "OpenRouter rejected Pacis AI request",
        response.status,
        upstream,
      );
      return NextResponse.json({
        answer: world.answer || fallback[locale],
        sources,
        mode: world.answer ? "tavily" : "local",
        diagnostic: `OpenRouter returned HTTP ${response.status}.`,
      });
    }
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return NextResponse.json({
      answer:
        clean(data.choices?.[0]?.message?.content, 8000) || fallback[locale],
      sources,
      mode: "openrouter+tavily",
    });
  } catch (error) {
    console.error(
      "Pacis AI error",
      error instanceof Error ? error.message : error,
    );
    return NextResponse.json(
      { error: "Pacis AI is temporarily unavailable." },
      { status: 503 },
    );
  }
}
