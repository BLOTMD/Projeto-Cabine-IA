import type { PhotoStyleId } from "../src/types";

const BASE_IMAGE_PROMPT =
  "Edit this event photo. Preserve all people, faces, poses, and group composition. Do not remove anyone. Apply style:";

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
  "teste-api": "ok",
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
  musculoso: "humorous muscular fitness poster, playful gym atmosphere",
  robo: "friendly robot cyborg, subtle metal details, glowing circuits",
  rei: "playful royal noble, crown, elegant cape, polished portrait",
  fazendeiro: "friendly farmer, straw hat, countryside daylight",
};

export async function buildImagePrompt(style: string, customPrompt?: string): Promise<string> {
  const styleId = style as PhotoStyleId;
  if (styleId === "teste-api") return STYLE_PROMPTS["teste-api"];

  const selectedPrompt = styleId === "prompt-personalizado"
    ? normalizeCustomPrompt(customPrompt)
    : STYLE_PROMPTS[styleId] ?? STYLE_PROMPTS["cyberpunk-profissional"];

  return `${BASE_IMAGE_PROMPT} ${selectedPrompt}.`;
}

function normalizeCustomPrompt(customPrompt?: string): string {
  const prompt = customPrompt?.trim().replace(/\s+/g, " ");
  return prompt ? prompt.slice(0, 360) : STYLE_PROMPTS["prompt-personalizado"];
}
