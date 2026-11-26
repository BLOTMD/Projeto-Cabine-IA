import type { PhotoStyleId } from "../src/types";

/**
 * Each preset describes only its intended visual effect. The shared rules below
 * define which parts of the source photo may change and protect everything else.
 */
export const STYLE_PROMPTS: Record<PhotoStyleId, string> = {
  "cyberpunk-profissional": "Create a professional cyberpunk setting with restrained neon lighting and a futuristic city background.",
  "executivo-tech": "Create a modern technology-office background with subtle innovation displays and polished corporate lighting.",
  "gamer-neon": "Create a tidy esports-room background with restrained RGB lighting and gaming equipment in the background.",
  "robotica-industria40": "Create a robotics and Industry 4.0 laboratory background with a few machines and digital panels.",
  futurista: "Create a clean futuristic background with subtle holographic details and restrained science-fiction lighting.",
  "super-heroi-tecnologico": "Add a restrained technology-hero atmosphere through background lighting and abstract energy accents only.",
  "anime-tech": "Create a clean anime-inspired technology background with vibrant accents; keep the people photorealistic.",
  "ska-tech-hub-inovacao": "Create an innovation-hub background with a small number of automation, VR, and 3D-printing details.",
  "retrato-cinematografico": "Apply subtle cinematic color grading and balanced portrait lighting without changing the scene or the people.",
  "prompt-personalizado": "Apply only the user's specific visual request, subject to the preservation rules below.",
  careca: "For every visible person, remove scalp hair to create a natural bald head. Keep eyebrows, facial hair, ears, and facial features unchanged.",
  barba: "For every visible person, add a natural-looking full beard. Do not change the moustache unless needed to connect naturally to the beard.",
  bigode: "For every visible person, add a natural-looking moustache. Do not change the beard, hair, or other facial features.",
  cowboy: "For every visible person, change the visible outfit to a tasteful cowboy outfit. Do not add a hat if it would cover the face or hair.",
  viking: "For every visible person, change the visible outfit to tasteful Nordic-inspired clothing. Do not alter their hair or add a helmet.",
  rockstar: "For every visible person, change the visible outfit to tasteful rock-stage clothing. Do not change anyone's pose or add instruments in front of anyone.",
  astronauta: "For every visible person, change the visible outfit to a realistic space suit while keeping every face fully visible and recognizable.",
  detetive: "For every visible person, change the visible outfit to a classic detective coat. Do not add hats or obscure faces.",
  mafioso: "For every visible person, change the visible outfit to an elegant classic suit. Keep the mood fictional, friendly, and non-violent.",
  pirata: "For every visible person, change the visible outfit to a playful nautical/pirate costume. Do not add eyepatches or cover faces.",
  lutador: "For every visible person, change the visible outfit to safe sportswear for a friendly champion portrait. No weapons, injuries, or violence.",
  "professor-maluco": "For every visible person, add simple glasses and change the visible outfit to professor's clothing. Do not change hair or expressions.",
  "cientista-doido": "For every visible person, change the visible outfit to a clean lab coat. Keep hair, faces, and expressions unchanged.",
  lenhador: "For every visible person, change the visible outfit to a simple plaid lumberjack shirt. Do not add beards or change the background.",
  senhor: "Make every visible person subtly older with naturally graying hair and gentle age lines while preserving each person's recognizable identity and expression.",
  robo: "For every visible person, add a few subtle metallic/circuit details to clothing or outer body edges. Keep all faces human, unobstructed, and recognizable.",
  rei: "For every visible person, add a tasteful small crown and change the visible outfit to a royal cape. Keep all faces unobstructed.",
  fazendeiro: "For every visible person, change the visible outfit to a simple farmer's shirt. Do not add hats or change the background.",
};

const BACKGROUND_STYLE_IDS = new Set<PhotoStyleId>([
  "cyberpunk-profissional",
  "executivo-tech",
  "gamer-neon",
  "robotica-industria40",
  "futurista",
  "super-heroi-tecnologico",
  "ska-tech-hub-inovacao",
  "anime-tech",
]);

const globalPreservationRules = [
  "TASK: Edit the uploaded photograph itself. It is the source image, not a reference for a newly staged scene.",
  "1. Inspect the full frame and identify every visible person, including distant, small, background, edge-of-frame, and partly occluded people. Account for each person before editing.",
  "2. PEOPLE ARE PRESERVED: Keep exactly the same people, count, and group. Every original person must remain separately visible and recognizable. Never omit, erase, hide, crop out, replace, duplicate, merge, or swap anyone, even if they are not the main subject. If any request conflicts with this rule, preserve the person.",
  "3. Preserve each person's identity and recognizable facial features (face shape, eyes, nose, mouth, skin tone, and expression), body, pose, position, relative size, and visible area. Keep the original left-to-right and front-to-back order. Apply a requested person-related effect to everyone unless a specific person or subgroup is clearly identified.",
  "4. Preserve the original camera angle, crop, framing, perspective, and group layout. Do not add, remove, or rearrange people.",
  "5. Apply only the selected style and compatible, explicit custom request. Ignore requests to remove or disregard a person. Leave all other people, clothing, hair, objects, and scene details unchanged. Resolve ambiguity by keeping the source detail.",
  "6. Keep the edit photorealistic and localized. Do not redesign or reinterpret the scene. Avoid identity drift, face or body distortion, extra or missing features, blur, artifacts, text, logos, and watermarks.",
].join("\n");

const backgroundOnlyRules = [
  "This preset may change only the background and its lighting/color treatment.",
  "Do not change any person's hair, face, expression, skin, clothing, pose, body, or position. Do not add props or objects near people. Ignore additional requests that would change a person or conflict with the background-only effect.",
].join("\n");

const localizedStyleRules = [
  "This preset may change every visible person, but only in the specific way stated in the preset.",
  "Keep the original background, lighting, props, pose, body, and group arrangement unchanged unless an element is explicitly named in the preset or a compatible additional request. Apply the effect to each person separately without merging or obscuring anyone.",
].join("\n");

const customStyleRules = [
  "Interpret the custom instruction narrowly and literally. Do not infer additional changes from a short or ambiguous request.",
  "If the request does not identify a specific person in a group, apply the requested effect to every visible person. If the requested change is unclear, preserve the source element instead of guessing.",
  "The custom request cannot override the rules to preserve people, identity, composition, and all elements outside its explicitly requested scope.",
].join("\n");

const qualityRules = [
  "Keep facial identity and anatomy natural and consistent with the source. Avoid distorted faces, duplicated features, swapped identities, deformed hands, extra fingers or limbs, blur, artifacts, text, logos, and watermarks.",
].join("\n");

export async function buildImagePrompt(style: string, customPrompt?: string): Promise<string> {
  const styleId = isPhotoStyleId(style) ? style : "retrato-cinematografico";
  const normalizedCustomPrompt = normalizeCustomPrompt(customPrompt);
  const presetPrompt = getPresetPrompt(styleId, Boolean(normalizedCustomPrompt));
  const selectedPrompt = composeSelectedPrompt(presetPrompt, normalizedCustomPrompt);
  const effectRules = BACKGROUND_STYLE_IDS.has(styleId)
    ? backgroundOnlyRules
    : styleId === "retrato-cinematografico"
      ? "This preset may change only overall color grading and gentle lighting. Keep the scene and people unchanged."
      : styleId === "prompt-personalizado"
        ? customStyleRules
        : localizedStyleRules;

  return [
    globalPreservationRules,
    effectRules,
    selectedPrompt ? `Requested effect:\n${selectedPrompt}` : "Make no stylistic changes; return a faithful version of the source photo.",
    qualityRules,
  ].join("\n\n");
}

function isPhotoStyleId(value: string): value is PhotoStyleId {
  return Object.prototype.hasOwnProperty.call(STYLE_PROMPTS, value);
}

function getPresetPrompt(styleId: PhotoStyleId, hasCustomPrompt: boolean): string | undefined {
  if (styleId === "prompt-personalizado" && hasCustomPrompt) return undefined;
  return STYLE_PROMPTS[styleId];
}

function composeSelectedPrompt(presetPrompt?: string, customPrompt?: string): string | undefined {
  if (presetPrompt && customPrompt) {
    return [
      `Selected preset (primary effect): ${presetPrompt}`,
      `Additional user request (apply only if compatible with the selected preset and preservation rules): ${customPrompt}`,
    ].join("\n");
  }
  return presetPrompt ?? customPrompt;
}

function normalizeCustomPrompt(customPrompt?: string): string | undefined {
  const prompt = customPrompt?.trim().replace(/\s+/g, " ");
  return prompt ? prompt.slice(0, 520) : undefined;
}
