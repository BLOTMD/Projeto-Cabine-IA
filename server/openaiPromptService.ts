import { getOpenAIApiKey, getOpenAITextModel, parseOpenAIErrorResponse } from "./openaiConfig";

// Optional prompt refinement is disabled by default to avoid an extra paid API request per image.
export async function generateOpenAIImagePrompt(styleName: string, basePrompt = ""): Promise<string | undefined> {
  if (process.env.ENABLE_PROMPT_ENHANCEMENT?.toLowerCase() !== "true") return undefined;
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${getOpenAIApiKey()}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: getOpenAITextModel(),
        temperature: 0.4,
        max_tokens: 300,
        messages: [{ role: "user", content: [
          "Write a concise English image-edit prompt. Return only the prompt. Preserve every visible person's identity, count, pose, framing, and position. Avoid brands and copyrighted characters.",
          `Style: ${styleName}`,
          `Additional request: ${basePrompt || "none"}`,
        ].join("\n") }],
      }),
    });
    if (!response.ok) throw await parseOpenAIErrorResponse(response);
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return data.choices?.[0]?.message?.content?.trim() || undefined;
  } catch (error) {
    console.warn("OpenAI prompt enhancement failed; using local prompt fallback.", error instanceof Error ? error.message : error);
    return undefined;
  }
}
