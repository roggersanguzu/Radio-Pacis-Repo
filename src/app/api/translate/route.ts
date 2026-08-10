import { NextResponse } from "next/server";
import { isLocale } from "@/i18n/config";
const languageNames = { sw: "Kiswahili", ar: "Arabic", fr: "French" } as const;
export async function POST(request: Request) {
  try {
    const body = await request.json() as { locale?: string; strings?: string[] };
    if (!body.locale || !isLocale(body.locale) || body.locale === "en") return NextResponse.json({ translations: body.strings || [] });
    const strings = (body.strings || []).slice(0, 20).map(value => String(value).trim().slice(0, 350));
    if (!strings.length || strings.join("").length > 6_000) return NextResponse.json({ error: "Invalid translation batch" }, { status: 400 });
    const key = process.env.OPENROUTER_API_KEY;
    if (!key) return NextResponse.json({ error: "Translation service is not configured" }, { status: 503 });
    const maxTokens = Math.min(800, Math.max(160, Math.ceil(strings.join("").length * 1.5)));
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "https://www.radiopacis.org", "X-Title": "Radio Pacis localization" }, body: JSON.stringify({ model: "openai/gpt-4o-mini", temperature: 0, max_tokens: maxTokens, response_format: { type: "json_object" }, messages: [{ role: "system", content: `Translate every string into ${languageNames[body.locale as keyof typeof languageNames]}. Return only JSON in the exact shape {"translations":[...]}, preserving array order and length. Preserve Radio Pacis, personal names, frequencies, URLs, email addresses, phone numbers, dates and programme names. Do not explain.` }, { role: "user", content: JSON.stringify({ strings }) }] }), signal: AbortSignal.timeout(35_000) });
    if (!response.ok) { console.error("Translation upstream error", response.status); return NextResponse.json({ error: `Translation upstream returned ${response.status}` }, { status: 502 }); }
    const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const parsed = JSON.parse(data.choices?.[0]?.message?.content || "{}") as { translations?: unknown[] };
    if (!Array.isArray(parsed.translations) || parsed.translations.length !== strings.length) throw new Error("Invalid translation response");
    return NextResponse.json({ translations: parsed.translations.map((value, index) => String(value || strings[index])) });
  } catch (error) { console.error("Localization error", error instanceof Error ? error.message : error); return NextResponse.json({ error: "Translation unavailable" }, { status: 503 }); }
}
