export type TranslateLang = "id" | "en";

/**
 * Translates text between Indonesian and English using Google Translate's free
 * endpoint with MyMemory as fallback.
 */
export async function translateForEditor(
  text: string,
  from: TranslateLang,
  to: TranslateLang,
): Promise<string> {
  if (!text || text.trim() === "" || from === to) return text;

  const encoded = encodeURIComponent(text);

  // Primary: Free Google Translate API (No API key required, supports up to 5000 chars)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encoded}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (response.ok) {
      const data = await response.json();
      if (data && data[0]) {
        const translatedSegments = data[0]
          .map((segment: any) => segment[0])
          .join("");
        if (translatedSegments.trim()) {
          return translatedSegments;
        }
      }
    }
  } catch (error) {
    console.error("Google Translate free failed, falling back to MyMemory:", error);
  }

  // Fallback: MyMemory API (Supports up to 500 chars)
  try {
    const response = await fetch(
      `https://api.mymemory.translated.net/get?q=${encoded}&langpair=${from}|${to}`,
      { signal: AbortSignal.timeout(12000) },
    );
    const data = await response.json();
    if (response.ok && data.responseStatus === 200 && data.responseData?.translatedText?.trim()) {
      return data.responseData.translatedText;
    }
  } catch (error) {
    console.error("MyMemory translation failed:", error);
  }
  throw new Error("Terjemahan tidak tersedia.");
}

// Preserve the existing fallback for callers outside the CMS forms.
export async function translateText(text: string, from: TranslateLang, to: TranslateLang) {
  try {
    return await translateForEditor(text, from, to);
  } catch {
    return text;
  }
}
