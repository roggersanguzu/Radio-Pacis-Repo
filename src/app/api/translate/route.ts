import { NextResponse } from "next/server";
import { isLocale, type Locale } from "@/i18n/config";

const languageNames = { sw: "Kiswahili", ar: "Arabic", fr: "French" } as const;
let openRouterUnavailableUntil = 0;

async function translateWithOpenRouter(strings: string[], locale: Exclude<Locale, "en">) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key || Date.now() < openRouterUnavailableUntil) return null;

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "https://www.radiopacis.org",
      "X-Title": "Radio Pacis localization",
    },
    body: JSON.stringify({
      model: "openai/gpt-4o-mini",
      temperature: 0,
      max_tokens: 4096,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `Translate every string into ${languageNames[locale]}. Return only valid JSON in the exact shape {"translations":[...]}, preserving array order and length. Preserve Radio Pacis, personal names, frequencies, URLs, email addresses and phone numbers.`,
        },
        { role: "user", content: JSON.stringify({ strings }) },
      ],
    }),
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    if (response.status === 402 || response.status === 429) openRouterUnavailableUntil = Date.now() + 5 * 60_000;
    return null;
  }
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const json = (data.choices?.[0]?.message?.content || "").match(/\{[\s\S]*\}/)?.[0];
  if (!json) return null;
  const parsed = JSON.parse(json) as { translations?: unknown[] };
  if (!Array.isArray(parsed.translations) || parsed.translations.length !== strings.length) return null;
  return parsed.translations.map((value, index) => String(value || strings[index]));
}

async function translateWithFallback(strings: string[], locale: Exclude<Locale, "en">) {
  const translations = await Promise.all(strings.map(async (source) => {
    const url = new URL("https://translate.googleapis.com/translate_a/single");
    url.searchParams.set("client", "gtx");
    url.searchParams.set("sl", "en");
    url.searchParams.set("tl", locale);
    url.searchParams.set("dt", "t");
    url.searchParams.set("q", source);
    const response = await fetch(url, { signal: AbortSignal.timeout(8_000) });
    if (!response.ok) return source;
    const data = await response.json() as Array<Array<Array<string>>>;
    return data[0]?.map(part => part[0]).join("") || source;
  }));
  return translations;
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { locale?: string; strings?: string[] };
    if (!body.locale || !isLocale(body.locale)) {
      return NextResponse.json({ error: "Unsupported locale" }, { status: 400 });
    }

    if (!Array.isArray(body.strings) || body.strings.length > 5 || body.strings.some(value => typeof value !== "string" || value.length > 10000)) {
      return NextResponse.json({ error: "Invalid translation batch" }, { status: 400 });
    }
    const strings = body.strings.map(value => value.trim());
    if (body.locale === "en") return NextResponse.json({ translations: strings });
    if (!strings.length || strings.join("").length > 12_000) {
      return NextResponse.json({ error: "Invalid translation batch" }, { status: 400 });
    }

    const locale = body.locale as Exclude<Locale, "en">;
    const translations = await translateWithOpenRouter(strings, locale).catch(() => null)
      ?? await translateWithFallback(strings, locale);
    return NextResponse.json({ translations });
  } catch (error) {
    console.error("Localization error", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Translation unavailable" }, { status: 503 });
  }
}
