import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import {
  getLiveStations,
  getPublishedContent,
  getSiteSettings,
} from "@/lib/content";

export const runtime = "nodejs";

type ChatMessage = { role: "user" | "assistant"; content: string };
type ContextItem = {
  title?: string;
  category?: string;
  excerpt?: string;
  body?: string;
  metadata?: Record<string, unknown>;
};
type Source = { title: string; url: string };

const rateStore = globalThis as typeof globalThis & {
  radioPacisAssistantRate?: Map<string, number[]>;
};
const requestLog =
  rateStore.radioPacisAssistantRate || new Map<string, number[]>();
rateStore.radioPacisAssistantRate = requestLog;

function cleanText(value: unknown, max = 1500) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function allowed(ip: string) {
  const now = Date.now();
  const recent = (requestLog.get(ip) || []).filter(
    (time) => now - time < 60_000,
  );
  if (recent.length >= 12) return false;
  requestLog.set(ip, [...recent, now]);
  return true;
}

function describeItems(items: ContextItem[], limit: number) {
  return items.slice(0, limit).map((item) => ({
    title: cleanText(item.title, 160),
    category: cleanText(item.category, 80),
    summary: cleanText(item.excerpt || item.body, 320),
    details: item.metadata || {},
  }));
}

function contextualFallback(
  question: string,
  context: Awaited<ReturnType<typeof loadContext>>,
) {
  const query = question.toLowerCase();
  const stationList = context.stations
    .map((station) => `${station.frequency} in ${station.location}`)
    .join(", ");
  if (/frequency|station|listen|live|channel|tune/.test(query)) {
    return `You can listen to Radio Pacis on ${stationList}. Use the "Listen live" player at the bottom of this page and select your preferred location.`;
  }
  if (/contact|phone|whatsapp|email|reach/.test(query)) {
    return `You can reach Radio Pacis by phone at ${context.settings.contactPhone}, email at ${context.settings.contactEmail}, or WhatsApp at +${context.settings.whatsappNumber}.`;
  }
  if (/podcast|programme|program|show|schedule/.test(query)) {
    const programmes = context.programmes
      .slice(0, 5)
      .map((item) => item.title)
      .filter(Boolean)
      .join(", ");
    return `Radio Pacis offers live programmes and on-demand podcasts. Some programmes currently listed are ${programmes || "available in the Programmes section"}. Open Programmes for the weekly schedule or Podcasts to listen again.`;
  }
  if (/news|story|headline|latest/.test(query)) {
    const headlines = context.news
      .slice(0, 4)
      .map((item) => item.title)
      .filter(Boolean)
      .join("; ");
    return headlines
      ? `The latest Radio Pacis stories include: ${headlines}. Visit the News section to read the full reports.`
      : "Visit the News section for the newest reports from the Radio Pacis newsroom.";
  }
  if (/ayiko|nelson/.test(query)) {
    return "Ayiko Nelson Jr is part of the Programmes department. He is Lugbara, indigenous to Ayivu where Radio Pacis is located, and joined through the Candidate Mentor Programme in 2016 after volunteering as a drama member and helping pioneer children's programmes.";
  }
  if (/staff|presenter|team|employee/.test(query)) {
    const people = context.staff
      .slice(0, 8)
      .map((item) => item.title)
      .filter(Boolean)
      .join(", ");
    return `You can search the Staff page by name or department. Team members currently listed include ${people || "the Radio Pacis leadership, programmes and newsroom teams"}.`;
  }
  if (/arua|west nile|ayivu/.test(query)) {
    return "Arua is Radio Pacis's home in Uganda's West Nile region. The station serves communities across Arua and neighbouring areas through local news, faith, education, culture, music and public-interest conversations.";
  }
  if (
    /who are you|what is radio pacis|about radio pacis|mission|motto/.test(
      query,
    )
  ) {
    return 'Radio Pacis is a Catholic community radio network broadcasting from northern Uganda. Its motto is "Peace of Christ for all," and its mission centres on peace, trusted information, faith and community participation.';
  }
  return "I can help with Radio Pacis frequencies, live listening, programmes, podcasts, schedules, staff, news, Arua and West Nile. My live world-knowledge connection is not available at this moment, but you can still ask me about Radio Pacis.";
}

async function loadContext() {
  const [settings, stations, news, programmes, podcasts, staff] =
    await Promise.all([
      getSiteSettings(),
      getLiveStations(),
      getPublishedContent("news", 8),
      getPublishedContent("programme", 10),
      getPublishedContent("podcast", 10),
      getPublishedContent("staff", 30),
    ]);
  return {
    settings,
    stations,
    news: describeItems(news, 8),
    programmes: describeItems(programmes, 10),
    podcasts: describeItems(podcasts, 10),
    staff: describeItems(staff, 30),
  };
}

function extractAnswer(payload: {
  output?: Array<{
    content?: Array<{
      type?: string;
      text?: string;
      annotations?: Array<{ type?: string; title?: string; url?: string }>;
    }>;
  }>;
}) {
  const textParts: string[] = [];
  const sources = new Map<string, Source>();
  for (const item of payload.output || []) {
    for (const content of item.content || []) {
      if (content.type === "output_text" && content.text)
        textParts.push(content.text);
      for (const annotation of content.annotations || []) {
        if (annotation.type === "url_citation" && annotation.url)
          sources.set(annotation.url, {
            title: annotation.title || "Source",
            url: annotation.url,
          });
      }
    }
  }
  return {
    answer: textParts.join("\n").trim(),
    sources: [...sources.values()].slice(0, 4),
  };
}

function extractOpenRouterAnswer(payload: {
  choices?: Array<{
    message?: {
      content?: string;
      annotations?: Array<{
        type?: string;
        url_citation?: { title?: string; url?: string };
      }>;
    };
  }>;
}) {
  const message = payload.choices?.[0]?.message;
  const sources = new Map<string, Source>();
  for (const annotation of message?.annotations || []) {
    const citation = annotation.url_citation;
    if (annotation.type === "url_citation" && citation?.url)
      sources.set(citation.url, {
        title: citation.title || "Source",
        url: citation.url,
      });
  }
  return {
    answer: cleanText(message?.content, 8_000),
    sources: [...sources.values()].slice(0, 4),
  };
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowed(ip))
    return NextResponse.json(
      { error: "Please wait a moment before sending another question." },
      { status: 429 },
    );

  try {
    const body = (await request.json()) as { messages?: ChatMessage[] };
    const messages = (body.messages || [])
      .slice(-10)
      .filter(
        (message): message is ChatMessage =>
          (message.role === "user" || message.role === "assistant") &&
          typeof message.content === "string" &&
          message.content.trim().length > 0,
      )
      .map((message) => ({
        role: message.role,
        content: cleanText(message.content),
      }));
    const latestQuestion =
      [...messages].reverse().find((message) => message.role === "user")
        ?.content || "";
    if (
      !latestQuestion ||
      latestQuestion.length > 1500 ||
      messages.reduce((total, message) => total + message.content.length, 0) >
        8_000
    ) {
      return NextResponse.json(
        { error: "Please send a shorter question." },
        { status: 400 },
      );
    }

    const context = await loadContext();
    const apiKey =
      process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY;
    const useOpenRouter =
      Boolean(process.env.OPENROUTER_API_KEY) ||
      apiKey?.startsWith("sk-or-") === true;
    if (!apiKey)
      return NextResponse.json({
        answer: contextualFallback(latestQuestion, context),
        sources: [],
        mode: "local",
      });

    const instructions = `You are Radio Pacis Assistant, the helpful digital guide for Radio Pacis Uganda.
Your first greeting in a new conversation is exactly: ""Maru Anguzu i, ma Radio Pacis AI-Assistant ni"". Then ask how you can help.
Answer warmly, accurately and clearly. Be concise unless the user asks for detail. Understand simple Lugbara greetings, Ugandan English and ordinary spelling mistakes.
Prioritise the supplied official Radio Pacis context for questions about the station. Never invent a schedule, person, programme, headline, contact detail or claim to speak officially when the context does not establish it. Direct listeners to the relevant website section when useful.
Radio Pacis is based in Arua in Uganda's West Nile region. Its motto is ""Peace of Christ for all"". It broadcasts community news, faith, education, culture, dialogue and entertainment.
For current events or facts outside Radio Pacis, use web search and distinguish verified current information from general knowledge. Avoid partisan persuasion. For medical, legal, financial or emergency questions, give cautious general information and recommend appropriate local professional or emergency help.
Do not claim to complete transactions, publish content, contact staff or control the radio. Protect personal information.

OFFICIAL LIVE WEBSITE CONTEXT:
${JSON.stringify(context)}`;

    if (useOpenRouter) {
      const webSearchEnabled = process.env.OPENROUTER_WEB_SEARCH === "true";
      const openRouterResponse = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer":
              process.env.NEXT_PUBLIC_SITE_URL || "https://www.radiopacis.org",
            "X-Title": "Radio Pacis Assistant",
          },
          body: JSON.stringify({
            model: process.env.OPENROUTER_MODEL || "openrouter/free",
            messages: [
              { role: "system", content: instructions },
              ...messages,
            ],
            ...(webSearchEnabled
              ? { tools: [{ type: "openrouter:web_search" }] }
              : {}),
            max_tokens: 900,
            temperature: 0.35,
          }),
          signal: AbortSignal.timeout(45_000),
        },
      );
      if (!openRouterResponse.ok) {
        console.error(
          "Radio Pacis Assistant OpenRouter error",
          openRouterResponse.status,
          cleanText(await openRouterResponse.text(), 500),
        );
        return NextResponse.json({
          answer: contextualFallback(latestQuestion, context),
          sources: [],
          mode: "local",
        });
      }
      const result = extractOpenRouterAnswer(await openRouterResponse.json());
      if (!result.answer)
        throw new Error("OpenRouter returned an empty response");
      return NextResponse.json({ ...result, mode: "openrouter" });
    }

    const openAIResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-5.6-sol",
        instructions,
        input: messages,
        reasoning: { effort: "low" },
        text: { verbosity: "medium" },
        tools: [{ type: "web_search" }],
        max_output_tokens: 900,
        store: false,
        safety_identifier: createHash("sha256")
          .update(`radio-pacis:${ip}`)
          .digest("hex"),
      }),
      signal: AbortSignal.timeout(45_000),
    });

    if (!openAIResponse.ok) {
      console.error(
        "Radio Pacis Assistant upstream error",
        openAIResponse.status,
      );
      return NextResponse.json({
        answer: contextualFallback(latestQuestion, context),
        sources: [],
        mode: "local",
      });
    }
    const result = extractAnswer(await openAIResponse.json());
    if (!result.answer)
      throw new Error("The assistant returned an empty response");
    return NextResponse.json({ ...result, mode: "ai" });
  } catch (error) {
    console.error(
      "Radio Pacis Assistant error",
      error instanceof Error ? error.message : error,
    );
    return NextResponse.json(
      {
        error:
          "I could not complete that answer. Please try again in a moment.",
      },
      { status: 503 },
    );
  }
}
