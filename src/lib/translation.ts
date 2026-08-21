import { defaultLocale, locales, type Locale } from "@/i18n/config";

export const translatableContentFields = [
  "title",
  "excerpt",
  "body",
  "category",
  "location",
] as const;
export type TranslatableField = (typeof translatableContentFields)[number];
export type LocalizedFields = Partial<
  Record<
    Exclude<Locale, "en"> | "lgg",
    Partial<Record<TranslatableField, string>>
  >
>;
const targets: Record<Exclude<Locale, "en">, string> = {
  sw: "SW",
  ar: "AR",
  fr: "FR",
};

async function translateLugbara(values: string[]) {
  const endpoint = process.env.LUGBARA_TRANSLATION_API_URL;
  if (!endpoint) return values;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.LUGBARA_TRANSLATION_API_KEY
        ? { Authorization: `Bearer ${process.env.LUGBARA_TRANSLATION_API_KEY}` }
        : {}),
    },
    body: JSON.stringify({ source: "en", target: "lgg", texts: values }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok)
    throw new Error(`Lugbara translation service failed (${response.status})`);
  const data = (await response.json()) as { translations?: string[] };
  return data.translations?.length === values.length
    ? data.translations
    : values;
}

async function translateDeepL(values: string[], locale: Exclude<Locale, "en">) {
  const key = process.env.DEEPL_API_KEY;
  if (!key) return null;
  const endpoint =
    process.env.DEEPL_API_URL ||
    (key.endsWith(":fx")
      ? "https://api-free.deepl.com/v2/translate"
      : "https://api.deepl.com/v2/translate");
  const body = new URLSearchParams({
    source_lang: "EN",
    target_lang: targets[locale],
    preserve_formatting: "1",
  });
  values.forEach((value) => body.append("text", value));
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok)
    throw new Error(`DeepL translation failed (${response.status})`);
  const data = (await response.json()) as {
    translations?: Array<{ text: string }>;
  };
  return data.translations?.map((item) => item.text) || null;
}

async function translateGoogle(
  values: string[],
  locale: Exclude<Locale, "en">,
) {
  const key = process.env.GOOGLE_TRANSLATE_API_KEY;
  if (!key) return null;
  const response = await fetch(
    `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: values,
        source: "en",
        target: locale,
        format: "html",
      }),
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!response.ok)
    throw new Error(`Google translation failed (${response.status})`);
  const data = (await response.json()) as {
    data?: { translations?: Array<{ translatedText: string }> };
  };
  return data.data?.translations?.map((item) => item.translatedText) || null;
}

export async function translateStrings(
  values: string[],
  locale: Exclude<Locale, "en">,
): Promise<string[]> {
  if (!values.length) return [];
  const deepL = await translateDeepL(values, locale).catch(() => null);
  return (
    deepL ?? (await translateGoogle(values, locale).catch(() => null)) ?? values
  );
}

export async function buildLocalizations(
  source: Record<string, unknown>,
  previous: LocalizedFields = {},
): Promise<LocalizedFields> {
  const fields = translatableContentFields.filter(
    (field) =>
      typeof source[field] === "string" && String(source[field]).trim(),
  );
  if (!fields.length) return previous;
  const output: LocalizedFields = { ...previous };
  const targetLocales = locales.filter(
    (locale): locale is Exclude<Locale, "en"> => locale !== defaultLocale,
  );
  await Promise.all(
    targetLocales.map(async (locale) => {
      const translated = await translateStrings(
        fields.map((field) => String(source[field])),
        locale,
      );
      output[locale] = Object.fromEntries(
        fields.map((field, index) => [
          field,
          translated[index] || String(source[field]),
        ]),
      ) as Partial<Record<TranslatableField, string>>;
    }),
  );
  const lugbara = await translateLugbara(
    fields.map((field) => String(source[field])),
  ).catch(() => fields.map((field) => String(source[field])));
  output.lgg = Object.fromEntries(
    fields.map((field, index) => [
      field,
      lugbara[index] || String(source[field]),
    ]),
  ) as Partial<Record<TranslatableField, string>>;
  return output;
}

export function localizeDocument<T extends object>(
  document: T,
  locale: Locale,
): T {
  if (locale === defaultLocale || !document) return document;
  const source = document as Record<string, unknown>;
  const allLocalizations = source.localizations as LocalizedFields | undefined;
  const localized = locale === "en" ? undefined : allLocalizations?.[locale];
  if (!localized) return document;
  const result: Record<string, unknown> = { ...source };
  for (const field of translatableContentFields)
    result[field] = localized[field]?.trim() || source[field];
  return result as T;
}
