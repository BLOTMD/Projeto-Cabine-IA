import { getGeminiApiKey, getGeminiTextModel, parseGeminiErrorResponse } from "./geminiConfig";

export async function generateGeminiImagePrompt(styleName: string, basePrompt = ""): Promise<string | undefined> {
  try {
    const apiKey = getGeminiApiKey();
    const model = getGeminiTextModel();
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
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
                  "- Preserve every visible person, recognizable face, body, pose, framing, and relative position.",
                  "- Do not remove, crop, replace, add, or ignore any visible person.",
                  "- Keep the original full composition and visible body areas.",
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
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 420,
        },
      }),
    });

    if (!response.ok) {
      throw await parseGeminiErrorResponse(response);
    }

    const data = (await response.json()) as GeminiTextResponse;
    const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
    return text || undefined;
  } catch (error) {
    console.warn(
      "Gemini prompt enhancement failed; using local prompt fallback.",
      error instanceof Error ? error.message : error,
    );
    return undefined;
  }
}

type GeminiTextResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
};
