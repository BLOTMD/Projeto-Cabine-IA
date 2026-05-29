import type { PhotoStyleId } from "../src/types";

export const STYLE_PROMPTS: Record<PhotoStyleId, string> = {
  "cyberpunk-profissional": "clean professional cyberpunk, neon lights, futuristic city, realistic",
  "executivo-tech": "modern tech executive, innovation office, polished corporate lighting",
  "gamer-neon": "neon gamer esports scene, RGB lights, energetic and modern",
  "robotica-industria40": "robotics and Industry 4.0 lab, machines, digital panels",
  futurista: "futuristic neon portrait, holograms, clean sci-fi lighting",
  "super-heroi-tecnologico": "technology superhero armor, cinematic energy, heroic lighting",
  "anime-tech": "clean anime technology style, vibrant futuristic background",
  "ska-tech-hub-inovacao": "SKA Tech Hub innovation, automation, VR, 3D printing, digital industry",
  "retrato-cinematografico": "cinematic portrait enhancement, better light, contrast, sharpness",
  "prompt-personalizado": "custom user style",
  careca: "fun bald version, natural skin, recognizable face",
  barba: "full beard, rugged styling, natural portrait",
  bigode: "large stylish moustache, playful clean portrait",
  cowboy: "stylish cowboy, hat, western jacket, warm cinematic light",
  viking: "friendly epic viking, Nordic atmosphere, dramatic light",
  rockstar: "rockstar, leather jacket, concert stage lights",
  astronauta: "astronaut suit, futuristic space base, cinematic light",
  detetive: "classic detective, trench coat, noir investigation mood",
  mafioso: "fictional elegant boss, classic suit, vintage office, non-violent",
  pirata: "playful pirate adventurer, nautical background, event-photo style",
  lutador: "friendly champion fighter poster, arena lights, non-violent",
  "professor-maluco": "fun eccentric professor, glasses, chalkboard formulas",
  "cientista-doido": "fun mad scientist, lab coat, glowing lab equipment",
  lenhador: "friendly lumberjack, plaid shirt, warm forest background",
  senhor: "tasteful older version, gray hair, recognizable identity",
  robo: "friendly robot cyborg, subtle metal details, glowing circuits",
  rei: "playful royal noble, crown, elegant cape, polished portrait",
  fazendeiro: "friendly farmer, straw hat, countryside daylight",
};

export const baseIdentityPrompt = [
  "Use the uploaded photo as the strict identity reference.",
  "Preserve the same people from the original image, keeping their facial identity, age appearance, skin tone, hairstyle, facial proportions, expression, body position, relative placement, visible body areas, and clothing structure as close as possible.",
  "Do not add extra people. Do not remove any person. Do not replace faces. Do not change the number of people.",
  "If the original photo contains a couple, trio, or group, every visible person must remain present, recognizable, clearly separated, and represented with similar importance.",
].join(" ");

export const qualityPrompt = [
  "Generate a high-quality, sharp, well-lit, professional event-photo result.",
  "Maintain high facial fidelity, realistic anatomy, natural proportions, aligned eyes, correct mouth and nose structure, coherent hair, and well-formed hands and fingers.",
  "Avoid distorted faces, duplicated faces, swapped identities, deformed hands, extra fingers, missing fingers, extra limbs, melted features, asymmetry, artifacts, blur, oversmoothing, low-detail results, strange cropping, and inconsistent lighting.",
].join(" ");

const styleApplicationPrompt = [
  "Apply the selected theme/style clearly through the environment, lighting, clothing treatment, textures, and tasteful supporting details.",
  "The style must never cover faces, hide people, replace identity, add background characters, create crowds, or introduce unrelated objects.",
  "If strong stylization conflicts with preserving the people accurately, prioritize identity, anatomy, and group composition over extreme style changes.",
].join(" ");

const compositionPrompt = [
  "Keep the original framing, camera angle, body orientation, face direction, relative sizes, and group layout as close as possible.",
  "Do not zoom in if it cuts a person out, and do not zoom out so far that faces lose importance.",
  "Keep the people as the main subject; the background should support the theme without competing with faces.",
].join(" ");

const economyPrompt = [
  "Use a controlled, stable composition with a clean thematic background, moderate scene complexity, and detail concentrated on faces, bodies, and important clothing elements.",
  "Avoid visual clutter, excessive secondary objects, chaotic lighting, radical reinterpretation, and unnecessary micro-detail in the background.",
].join(" ");

const negativePrompt = [
  "Negative constraints: no extra people, no missing people, no replaced faces, no identity swap, no duplicated faces, no hidden people, no extra limbs, no extra fingers, no deformed hands, no distorted anatomy, no melted facial features, no random objects, no unrelated symbols, no text, no watermark, no signature, no blurry or low-detail output.",
].join(" ");

export async function buildImagePrompt(style: string, customPrompt?: string): Promise<string> {
  const styleId = style as PhotoStyleId;
  const normalizedCustomPrompt = normalizeCustomPrompt(customPrompt);
  const presetPrompt = getPresetPrompt(styleId, Boolean(normalizedCustomPrompt));

  const selectedPrompt =
    composeSelectedPrompt(presetPrompt, normalizedCustomPrompt) ??
    STYLE_PROMPTS["cyberpunk-profissional"];

  return buildComprehensivePrompt(selectedPrompt);
}

function getPresetPrompt(styleId: PhotoStyleId, hasCustomPrompt: boolean): string | undefined {
  if (styleId === "prompt-personalizado" && hasCustomPrompt) return undefined;
  return STYLE_PROMPTS[styleId];
}

function composeSelectedPrompt(
  presetPrompt?: string,
  customPrompt?: string,
): string | undefined {
  if (presetPrompt && customPrompt) {
    return [
      `Apply the selected preset effect: ${presetPrompt}.`,
      `Additionally, apply this custom request: ${customPrompt}.`,
      "Apply both requests together in one coherent final image without letting either request override the other.",
    ].join(" ");
  }

  return presetPrompt ?? customPrompt;
}

function normalizeCustomPrompt(customPrompt?: string): string | undefined {
  const prompt = customPrompt?.trim().replace(/\s+/g, " ");
  return prompt ? prompt.slice(0, 520) : undefined;
}

function buildComprehensivePrompt(selectedStyle: string): string {
  return [
    baseIdentityPrompt,
    qualityPrompt,
    compositionPrompt,
    styleApplicationPrompt,
    economyPrompt,
    `Selected theme/style or custom instruction: ${selectedStyle}.`,
    "Produce one final edited image that follows the selected theme while preserving every original person with strict facial and anatomical fidelity.",
    negativePrompt,
  ].join("\n\n");
}
