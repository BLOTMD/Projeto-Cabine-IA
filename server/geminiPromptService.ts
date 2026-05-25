import { GoogleGenAI } from "@google/genai";

const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

export async function generateGeminiImagePrompt(styleName: string, basePrompt = ""): Promise<string | undefined> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return undefined;

  const client = new GoogleGenAI({ apiKey });

  try {
    const response = await client.models.generateContent({
      model: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: [
                "You write concise English image-edit prompts for an AI photo booth.",
                "Return only the final prompt text. Do not mention copyrighted characters, brands, or specific protected franchises.",
                "",
                "Create an optimized image-edit prompt for this photo booth style.",
                `Style name: ${styleName}`,
                `Local base prompt: ${basePrompt || "none"}`,
                "",
                "Rules:",
                "- Preserve the person's facial identity and recognizable face.",
                "- Keep original framing, head position, face proportions, and visible body area.",
                "- Do not crop the head or face.",
                "- Do not zoom in or distort eyes, mouth, nose, or facial structure.",
                "- Apply the selected style in a fun, visually clear, generic way.",
                "- Make it look like a polished event photo booth result.",
                "- Use descriptive English.",
                "- Avoid copyrighted characters, brands, or specific franchises.",
              ].join("\n"),
            },
          ],
        },
      ],
      config: {
        temperature: 0.4,
        maxOutputTokens: 420,
      },
    });

    const text = response.text?.trim();
    return text || undefined;
  } catch (error) {
    console.warn(
      "Gemini prompt enhancement failed; using local prompt fallback.",
      error instanceof Error ? error.message : error,
    );
    return undefined;
  }
}
