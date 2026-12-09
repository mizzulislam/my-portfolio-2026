export type TranslateLang = "id" | "en";

/**
 * Translates text between Indonesian and English using Google Translate's free
 * endpoint with MyMemory as fallback.
 */
export async function translateText(
  text: string,
  from: TranslateLang,
  to: TranslateLang,
): Promise<string> {
  if (!text || text.trim() === "" || from === to) return text;

  const encoded = encodeURIComponent(text);

  // Primary: Free Google Translate API (No API key required, supports up to 5000 chars)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encoded}`;
    const response = await fetch(url);
    if (response.ok) {
      const data = await response.json();
      if (data && data[0]) {
        const translatedSegments = data[0]
          .map((segment: any) => segment[0])
          .join("");
        if (translatedSegments) {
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
    );
    const data = await response.json();
    if (data.responseStatus === 200) {
      return data.responseData.translatedText || text;
    }
    return text;
  } catch (error) {
    console.error("MyMemory translation failed:", error);
    return text;
  }
}

export async function translateToIndonesian(text: string): Promise<string> {
  if (!text || text.trim() === "") return "";
  return translateText(text, "en", "id");
}

export async function translateArrayToIndonesian(
  items: string[],
): Promise<string[]> {
  if (!items || items.length === 0) return [];

  try {
    return await Promise.all(items.map((item) => translateToIndonesian(item)));
  } catch (error) {
    console.error("Batch translation failed:", error);
    return items;
  }
}
