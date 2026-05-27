import { buildFinalPrompt, getPhotoTemplate } from "../src/editor/templates";
import { generateGeminiImagePrompt } from "./geminiPromptService";

export async function buildImagePrompt(style: string, customPrompt?: string): Promise<string> {
  const template = getPhotoTemplate(style);
  const prompt = style === "prompt-personalizado"
    ? buildFinalPrompt(template.prompt, customPrompt)
    : template.prompt;
  if (prompt === "ok") return prompt;

  const geminiPrompt = await generateGeminiImagePrompt(template.name, prompt);
  return geminiPrompt ?? prompt;
}
