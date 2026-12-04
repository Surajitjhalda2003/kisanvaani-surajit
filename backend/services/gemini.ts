import type { Language, Principal } from './access';

const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  te: 'Telugu',
  ta: 'Tamil',
};

export interface GeminiFallback {
  text: string | null;
  model: string;
  configured: boolean;
}

export async function askGeminiFallback(
  principal: Principal,
  question: string,
): Promise<GeminiFallback> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-flash-lite-latest';
  if (!apiKey) return { text: null, model, configured: false };

  const prompt = [
    'You are a general agricultural assistant for a small-farmer cooperative demo.',
    `Answer in ${LANGUAGE_NAMES[principal.language]}.`,
    'Use 2 to 4 short sentences.',
    'The user may ask an agricultural question that is not covered by the local dataset.',
    'Do not invent, estimate, or state any price, dose, quantity, loan amount, interest rate, subsidy amount, stock count, date, or treatment limit.',
    'Do not recommend banned or restricted chemicals.',
    'Do not give investment or loan advice.',
    'Do not claim that an answer is verified from the local records.',
    'For uncertain, hazardous, disease-diagnosis, pesticide, or financial decisions, recommend consulting an expert or field officer.',
    'Do not include markdown tables or links.',
    `Farmer question: ${question.slice(0, 1000)}`,
  ].join('\n');

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}` +
    ':generateContent';

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text:
                'Synthetic training data is used by this app. Gemini may provide only general educational guidance.',
            },
          ],
        },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 300,
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      console.error('[kv-gemini]', JSON.stringify({ status: response.status, model }));
      return { text: null, model, configured: true };
    }

    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text?.trim())
      .filter((part): part is string => Boolean(part))
      .join('\n')
      .replace(/\s+\n/g, '\n')
      .trim();

    return { text: text || null, model, configured: true };
  } catch (error) {
    console.error('[kv-gemini]', JSON.stringify({ error: error instanceof Error ? error.name : 'unknown', model }));
    return { text: null, model, configured: true };
  }
}
