import { getPhotoTemplate } from "../src/editor/templates";
import { generateGeminiImagePrompt } from "./geminiPromptService";

export async function buildImagePrompt(style: string): Promise<string> {
  const template = getPhotoTemplate(style);
  const geminiPrompt = await generateGeminiImagePrompt(template.name, template.prompt);
  return geminiPrompt ?? template.prompt;
}
