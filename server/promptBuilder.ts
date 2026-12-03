import type { PhotoStyleId } from "../src/types";

/**
 * Each preset describes only its intended visual effect. The shared rules below
 * define which parts of the source photo may change and protect everything else.
 */
export const STYLE_PROMPTS: Record<PhotoStyleId, string> = {
  "cyberpunk-profissional": "Transform the setting into a polished cyberpunk city at night: layered architecture, luminous signs without readable text, wet reflective surfaces, and controlled cyan-magenta neon. Replace each visible person's original clothing with a clearly distinct, tailored cyberpunk outfit: structured jacket, technical fabrics, layered streetwear, and restrained luminous accents. Make the wardrobe change obvious, detailed, cohesive, and photorealistic; no armor, masks, logos, or face coverings.",
  "executivo-tech": "Transform the setting into a premium technology-company office with glass meeting rooms, tasteful digital displays, modern workstations, and soft architectural lighting. Replace each visible person's original clothes with clearly distinct executive-tech attire: well-fitted contemporary blazer, refined shirt or blouse, and coordinated professional details. Make the clothing look polished and visibly different while keeping it natural and appropriate to each person.",
  "gamer-neon": "Transform the setting into a convincing esports studio with gaming stations, acoustic panels, subtle RGB strips, and a dramatic but tidy tournament atmosphere. Replace each visible person's original clothes with clearly distinct gamer or esports streetwear: coordinated team-style jacket or hoodie, modern technical fabrics, and tasteful colored accents. Make the wardrobe change obvious; keep faces unobstructed and photorealistic.",
  "robotica-industria40": "Transform the setting into a fully realized Industry 4.0 robotics laboratory with robotic arms, precision equipment, workbenches, and restrained digital status panels. Replace each visible person's original clothes with clearly distinct professional technical attire: clean lab coat or fitted work jacket, practical layers, and subtle safety details appropriate to the scene. Keep it realistic and do not add equipment in front of people.",
  futurista: "Transform the setting into a richly detailed but believable near-future environment with architectural lighting, holographic interfaces, and advanced materials. Replace each visible person's original clothes with a clearly distinct futuristic ensemble: elegant structured layers, technical textiles, refined seams, and a coherent science-fiction palette. Make the change obvious without bulky armor, masks, or face coverings.",
  "super-heroi-tecnologico": "Transform the scene into an original technology-hero cinematic setting with dramatic city architecture, controlled energy lighting, and a strong heroic color palette. Replace each visible person's original clothes with a clearly distinct original tech-hero suit: fitted technical fabric, layered panels, subtle protective armor, and personalized colors. Make the outfit unmistakably heroic while leaving every face uncovered; no logos, weapons, masks, or copied characters.",
  "anime-tech": "Transform the scene into a vivid anime-inspired technology world with colorful futuristic architecture, luminous interfaces, and energetic lighting. Replace each visible person's original clothes with clearly distinct anime-tech fashion: expressive layered jackets, graphic color blocking, technical accessories, and coordinated futuristic details. Keep people, faces, proportions, and fabric rendering photorealistic; do not turn the people into drawings.",
  "ska-tech-hub-inovacao": "Transform the setting into a modern innovation hub with visible but uncluttered VR, robotics, 3D-printing, and automation stations. Replace each visible person's original clothes with clearly distinct, polished technology-company attire: coordinated smart-casual layers, contemporary jackets, and professional creative-team styling. Ensure the wardrobe visibly changes while remaining plausible.",
  "retrato-cinematografico": "Create a polished cinematic portrait with intentional dramatic yet natural lighting, rich tonal depth, and a cohesive film color grade. Restyle each visible person's outfit into a clearly more refined cinematic portrait wardrobe, such as a well-fitted jacket, elegant blouse, or coordinated formal-casual layers. Make clothing visibly more polished while preserving modesty, coverage, pose, and personal identity; keep the original setting recognizable.",
  "prompt-personalizado": "Apply only the user's specific visual request, subject to the preservation rules below.",
  careca: "For every visible person, remove scalp hair to create a natural bald head. Keep eyebrows, facial hair, ears, and facial features unchanged.",
  barba: "For every visible person, add a natural-looking full beard. Do not change the moustache unless needed to connect naturally to the beard.",
  bigode: "For every visible person, add a natural-looking moustache. Do not change the beard, hair, or other facial features.",
  cowboy: "Transform the background into a cinematic Western frontier town or ranch with dusty golden light and wooden architecture. Replace every visible person's original clothes with a clearly distinct Western outfit: denim or canvas layers, a fitted vest or jacket, neckerchief, and tasteful cowboy details. A hat is allowed only when it does not obscure the face. Keep the scene friendly and photorealistic.",
  viking: "Transform the background into a dramatic Nordic coastal settlement or timber hall with cool atmospheric light. Replace every visible person's original clothes with clearly distinct layered Norse-inspired tunics, wool, leather, and tasteful fur-trim details. No helmets, weapons, or changes to hair; keep faces visible and the mood adventurous, not violent.",
  rockstar: "Transform the background into a live-music stage or backstage setting with concert lights, amps, and a subtle audience glow. Replace every visible person's original clothes with a clearly distinct rock-star look: statement jacket, layered dark clothing, and tasteful stage details. Preserve poses and keep instruments or props away from faces and bodies.",
  astronauta: "Transform the background into a believable orbital station or lunar base with windows, muted instrument panels, and cinematic space light. Replace every visible person's original clothes with a clearly distinct, detailed modern astronaut suit with fabric seams, mission-style patches without readable logos, and realistic life-support details. Keep helmets off and faces fully visible.",
  detetive: "Transform the background into a cinematic detective setting, such as a moody city street or warmly lit investigation office with restrained noir lighting. Replace every visible person's original clothes with a clearly distinct classic detective outfit: tailored trench coat, collared shirt, and refined period-inspired layers. No hats or props that obscure faces; avoid weapons and violence.",
  mafioso: "Transform the background into an elegant vintage city lounge or upscale classic interior with cinematic warm light. Replace every visible person's original clothes with a clearly distinct, sharply tailored classic suit, crisp shirt, and tasteful formal details. Keep the tone friendly and fictional, with no weapons, criminal activity, or violence.",
  pirata: "Transform the background into a richly atmospheric but friendly sailing-ship deck with ocean, sails, and warm adventure lighting. Replace every visible person's original clothes with a clearly distinct nautical pirate costume: layered vest or coat, sash, textured shirt, and tasteful seafaring details. No eyepatches or face coverings; keep all faces unobstructed.",
  lutador: "Transform the background into an energetic but safe sports arena or boxing gym with ring ropes, spotlights, and a cheering crowd kept behind the people. Replace every visible person's original clothes with clearly distinct athletic champion attire: fitted sportswear, gloves only if compatible with the pose, and event-style accents. No weapons, injuries, aggression, or violence.",
  "professor-maluco": "Transform the background into a lively classroom or curious inventor's study with a chalkboard of abstract diagrams, books, and warm practical light. Replace every visible person's original clothes with clearly distinct professor-inspired attire: cardigan, tweed or smart jacket, shirt or blouse, and playful academic details. Simple glasses may be added only if they do not obscure the eyes; keep hair and expressions recognizable.",
  "cientista-doido": "Transform the background into a colorful, orderly science laboratory with glassware, safe equipment, and soft experiment-like light. Replace every visible person's original clothes with clearly distinct clean lab coats over suitable professional clothing, adding subtle scientific details. Keep hair, faces, and expressions unchanged; no dangerous experiments or clutter in front of people.",
  lenhador: "Transform the background into a wooded lumber camp or forest cabin exterior with natural green and warm wood tones. Replace every visible person's original clothes with clearly distinct lumberjack workwear: bold plaid flannel, sturdy vest or jacket, and practical layers. Do not add beards, tools, or weapons; keep the scene friendly and photorealistic.",
  senhor: "Make every visible person subtly older with naturally graying hair and gentle age lines while preserving each person's recognizable identity and expression.",
  robo: "Transform the background into a sleek robotics lab or futuristic city interior with cool technical lighting. Give each visible person clearly visible, tasteful cybernetic styling through metallic garment panels, circuit-like trim, and subtle mechanical details on outer clothing only. Keep every face fully human, unobstructed, and recognizable; do not replace bodies with robots.",
  rei: "Transform the background into a regal hall or castle interior with rich but tasteful royal colors. Replace every visible person's original clothes with a clearly distinct royal ensemble: elegant robe or cape, embroidered trim, and coordinated formal layers; add a small crown only if it does not obscure the face. Keep the mood playful and friendly.",
  fazendeiro: "Transform the background into a welcoming farm or countryside scene with fields, a barn, and warm daylight. Replace every visible person's original clothes with clearly distinct practical farmer attire: work shirt, denim or canvas overalls, and sturdy layers. A straw hat is allowed only if it does not shadow or cover the face; keep the mood cheerful.",
  "reality-show-cozinha": "Set the scene inside a theatrical TV cooking-show set: stainless-steel island counters, copper pans, a wall of bright ingredient shelves, overhead studio spotlights, and a dramatic red-and-gold palette. Replace every visible person's clothes with a clearly different chef uniform: double-breasted jacket, contrasting apron, and neatly tied kitchen scarf. Keep the set like a real broadcast kitchen; no readable writing, no food covering anyone.",
  "festa-pijama-alienigena": "Set the scene in a softly lit spaceship sleeping cabin with round portholes showing a starfield, floating cushions, a tiny robot night-light, and indigo-violet lighting. Replace everyone's clothes with visibly different cozy pajamas patterned with moons, stars, or rockets, plus slippers where visible. The result is a candid sleepover, not a control room; keep all faces uncovered.",
  "escritorio-dos-gatos": "Set the scene in a sunlit glass office with tiny cat-sized desks, paper stacks, plants, and a few cats in miniature ties seated in the distant background. Dress every visible person in distinct modern office wear with a subtle feline accessory such as a cat-shaped pin or tie. Keep the cats small and behind the humans; do not turn people into cats.",
  "praia-espacial": "Set the scene on a vivid extraterrestrial beach with lavender sand, turquoise shallow water, coral-like alien palms, a striped parasol, and one large ringed planet low in the sky. Replace everyone's clothes with clearly different tasteful space-resort swimwear or light vacation layers in coral and aqua. Do not use spaceship interiors or astronaut suits; keep faces unobstructed.",
  "reino-cogumelos": "Set the scene in an enchanted forest court among oversized red, cream, and violet mushrooms, glowing fireflies, mossy steps, and a tiny fairytale pavilion. Replace each person's clothes with distinct storybook noble attire: velvet tunics or gowns, embroidered capes, and small botanical ornaments. Use a rich plum-and-moss palette; keep the people fully human and the mood whimsical.",
  "academia-patos": "Set the scene in a bright neighborhood gym with a rubber floor, squat racks, water bottles, and a few small ducks wearing sweatbands as comic trainers in the far background. Dress every visible person in distinct practical athletic gear with lime and navy accents. Keep the ducks behind the people and the gym realistic; do not place weights or equipment in anyone's hands unless their pose already supports it.",
  "cafe-submarino": "Set the scene inside a cozy deep-sea cafe with a large brass-rimmed porthole, blue water, drifting bubbles, coral silhouettes, tiled counter, and warm amber pendant lamps. Dress every person as cafe staff or guests in clearly changed sea-glass-colored aprons, shirts, or knitwear. Keep this an indoor cafe, not a ballroom or beach; fish remain outside the window.",
  "circo-galactico": "Set the scene beneath a midnight-blue big-top tent with a striped ring, star-shaped spotlights, velvet curtains, and tiny planets visible through the open roof. Dress every person in distinct classic circus-performer costumes with satin panels, sequins, and playful color blocking; no masks, face paint, or face coverings. Do not change people into aliens or add risky stunts.",
  "feira-medieval": "Set the scene on a cobbled medieval market street with canvas stalls, hanging lanterns, pottery, woven baskets, and a timber clock tower. Dress every person in distinct artisan or merchant garments: linen tunics, textured aprons, belts, and layered skirts or trousers in earthy colors. Show harmless handmade curiosities on the stalls; no magic lab, armor, or weapons.",
  "detetives-abacaxi": "Set the scene in a 1940s-style detective office with venetian-blind shadows, a desk lamp, a corkboard containing a pineapple sketch and harmless clue cards, and one real pineapple on a side table. Dress everyone in distinct noir trench coats, collared shirts, and period-inspired hats only if they leave faces clear. Use charcoal, cream, and pineapple-gold; keep it playful, not criminal or violent.",
  "banda-robos": "Set the scene on a compact live-music stage with drum kit, guitar amplifiers, cables, saturated electric-blue and magenta lights, and a small audience blur. Dress each person as a human performer in a different metallic-textured band jacket with circuit embroidery and stagewear. Keep faces plainly human, add no robot heads, and do not put instruments across anyone's face or body.",
  "confeitaria-nuvens": "Set the scene in an airy patisserie perched above soft pink-and-cream clouds, with a glass pastry case, piped cakes, pastel macarons, and warm morning sunlight. Replace everyone's clothes with distinct baker outfits: crisp white or pastel jacket, striped apron, and a neckerchief. Keep the pastries on counters and clouds outside; no space motifs or floating food near faces.",
  "museu-dinossauros": "Set the scene in a grand natural-history museum hall with a towering sauropod skeleton behind the group, fossil display cases, polished stone floor, and daylight from a high skylight. Dress people as museum guides and field paleontologists in khaki shirts, utility vests, and exhibit badges without readable text. Keep fossils behind the people; no living dinosaur or jungle setting.",
  "rodeio-lunar": "Set the scene in a circular lunar rodeo arena with powdery gray regolith, low metal railings, a black sky, and the blue Earth visible above the horizon. Dress every person in a distinct space-western outfit combining denim, a cowboy hat that does not shade the face, and silver pressure-suit details. Keep it a friendly staged event with no animals, falls, or violence.",
  "trem-deserto": "Set the scene inside a vintage luxury train carriage with polished walnut, brass luggage racks, patterned upholstery, and a wide window onto a sunlit ochre desert. Dress everyone in distinct elegant travel clothes from a classic rail journey: tailored jackets, scarves, blouses, and refined hats only when faces remain clear. Keep it grounded and photorealistic; no sci-fi train or dunes inside the carriage.",
  "ilha-inflaveis": "Set the scene on a turquoise tropical lagoon with a sandy islet, palms, bright sun, and oversized inflatable flamingo, ring, and beach-ball floats clearly placed in the water behind the group. Replace everyone's clothes with visibly different cheerful resort wear: printed shirts, light cover-ups, and tasteful swimwear suited to the original coverage. No toys in front of faces and no extraterrestrial scenery.",
  "laboratorio-pocoes": "Set the scene in a whimsical alchemist's workshop with a wooden bench, labeled-by-color glass vials, brass scales, dried herbs, and violet-green liquid glowing inside flasks. Dress everyone in distinct practical alchemist aprons over dark layered clothing, with protective sleeves and small potion-bottle accessories. Keep it a tabletop workshop, not a modern science lab; no smoke or dangerous effects.",
  "supermercado-futuro": "Set the scene in a clean 3000s grocery store with luminous aisle markers made only of abstract symbols, transparent checkout screens, fresh produce pods, and one compact self-driving cart behind the group. Dress people in contemporary casual outfits with subtle wearable-tech accents, not business suits or space uniforms. Keep shelves organized and products realistic; no floating groceries.",
  "telejornal-alienigena": "Set the scene in a polished interplanetary news studio with a curved broadcast desk, camera rigs, cool blue screens showing abstract orbital graphics, and a single planet through the window. Dress every person as a distinct news anchor in sharply tailored jewel-tone suits or blazers. Keep aliens as tiny background crew silhouettes only; no space suits, cats, or visual gags at the desk.",
  "danca-pinguins": "Set the scene in an elegant ice-dance ballroom with a glossy rink, frosted crystal arches, cool white spotlights, and a few small penguins in bow ties watching from behind a low barrier. Dress everyone in distinct formal dance outfits with flowing fabric and icy-blue accents, while preserving their exact poses. Keep penguins in the background and do not add skates to feet unless visible and plausible.",
  "disco-anos-70": "Set the scene in an authentic 1970s nightclub with a mirrored disco ball, amber and fuchsia spotlights, geometric wall panels, and a dark polished dance floor. Replace everyone's clothes with unmistakable era-specific disco fashion: flared trousers, wide collars, sequined tops, jumpsuits, and platform-inspired styling. Use warm retro film grain; no space or concert-stage elements.",
  "jardim-marte": "Set the scene inside a transparent greenhouse dome on Mars with red rock and distant dunes outside, hydroponic rails, unusual flowers, and a small watering station. Dress every person in clearly distinct botanical field coveralls with green gloves, utility pockets, and plant patches. Keep it a working garden, not a meeting room; faces visible and plants behind or beside people.",
  "baile-submarino": "Set the scene in a grand underwater ballroom with sweeping glass walls, moonlit deep-blue water, softly glowing coral chandeliers, and distant fish beyond the glass. Replace everyone's clothes with elaborate but tasteful ocean-inspired formalwear: flowing gowns, tailored tuxedos, pearl-like trim, and sea-glass colors. This is a formal dance hall, not a cafe; keep all faces and original poses clear.",
  "reuniao-marciana": "Set the scene in a practical corporate boardroom on Mars: long meeting table, transparent dome windows onto a red desert, paper charts, and one small wheeled assistant robot at the far end. Dress everyone in coordinated but distinct executive clothes with subtle Mars-mission details, such as rust-colored blazers and restrained technical badges. Keep a serious business-meeting look, not a news set or astronaut EVA scene.",
  "vila-brinquedo": "Set the scene at street level in a colorful toy village built from wooden blocks, painted model houses, oversized toy flowers, and a visible model-train track. Dress every person in cheerful explorer clothes with miniature-map and compass details, but keep their real body size and proportions unchanged. Make the village architecture toy-like; do not shrink, duplicate, or turn people into dolls.",
  "expedicao-gigantes": "Set the scene in a realistic old library where towering bookshelves and one open oversized atlas create dramatic forced perspective. Dress every person in practical expedition gear: canvas field jacket, utility vest, sturdy backpack straps, and a headlamp worn above but not over the face. Use warm amber reading lamps and deep wood tones; no toy village, fantasy magic, or scale changes to people.",
};

const THEMED_SCENE_STYLE_IDS = new Set<PhotoStyleId>([
  "cyberpunk-profissional",
  "executivo-tech",
  "gamer-neon",
  "robotica-industria40",
  "futurista",
  "super-heroi-tecnologico",
  "ska-tech-hub-inovacao",
  "anime-tech",
  "astronauta",
  "cowboy",
  "viking",
  "rockstar",
  "detetive",
  "mafioso",
  "pirata",
  "lutador",
  "professor-maluco",
  "cientista-doido",
  "lenhador",
  "robo",
  "rei",
  "fazendeiro",
  "reality-show-cozinha",
  "festa-pijama-alienigena",
  "escritorio-dos-gatos",
  "praia-espacial",
  "reino-cogumelos",
  "academia-patos",
  "cafe-submarino",
  "circo-galactico",
  "feira-medieval",
  "detetives-abacaxi",
  "banda-robos",
  "confeitaria-nuvens",
  "museu-dinossauros",
  "rodeio-lunar",
  "trem-deserto",
  "ilha-inflaveis",
  "laboratorio-pocoes",
  "supermercado-futuro",
  "telejornal-alienigena",
  "danca-pinguins",
  "disco-anos-70",
  "jardim-marte",
  "baile-submarino",
  "reuniao-marciana",
  "vila-brinquedo",
  "expedicao-gigantes",
]);

const globalPreservationRules = [
  "TASK: Edit the uploaded photograph itself. It is the source image, not a reference for a newly staged scene.",
  "1. Inspect the full frame and identify every visible person, including distant, small, background, edge-of-frame, and partly occluded people. Account for each person before editing.",
  "2. PEOPLE ARE PRESERVED: Keep exactly the same people, count, and group. Every original person must remain separately visible and recognizable. Never omit, erase, hide, crop out, replace, duplicate, merge, or swap anyone, even if they are not the main subject. If any request conflicts with this rule, preserve the person.",
  "3. Preserve each person's identity and recognizable facial features (face shape, eyes, nose, mouth, skin tone, and expression), body, pose, position, relative size, and visible area. Keep the original left-to-right and front-to-back order. Apply a requested person-related effect to everyone unless a specific person or subgroup is clearly identified.",
  "4. Preserve the original camera angle, crop, framing, perspective, and group layout. Do not add, remove, or rearrange people.",
  "5. For a themed style, visibly transform both the background and every person's visible outfit to match that theme. Replace original garments with a coherent, detailed, clearly different wardrobe; do not merely recolor the existing clothes or add a tiny accent. Fit new garments naturally to the original body, pose, perspective, and visible area. Do not invent hidden anatomy. For styles without a clothing theme, keep clothes unchanged unless explicitly requested.",
  "6. Apply only the selected style and compatible explicit custom request. Ignore requests to remove or disregard a person. Preserve every other untargeted feature. Resolve ambiguity by keeping the source detail.",
  "7. Aim for a strong, polished, immediately recognizable thematic transformation while retaining the source photograph's people and composition. Use the visual medium explicitly requested by the style; otherwise keep the result photorealistic. Avoid identity drift, face or body distortion, extra or missing features, blur, artifacts, text, logos, and watermarks.",
].join("\n");

const themedSceneRules = [
  "This is a full thematic restyling of the setting and visible wardrobe, not a subtle filter. Replace the original background with the named themed setting and replace visible garments with the named themed outfit for every visible person.",
  "Make both changes prominent, coherent, detailed, and photorealistic. Preserve each person's face, identity, hair, expression, skin, body, pose, and position. Fit clothing naturally to the existing pose and only edit visible garment areas. Keep faces unobstructed and do not add props in front of people.",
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

const photorealisticQualityRules = [
  "Keep facial identity and anatomy natural and consistent with the source. Avoid distorted faces, duplicated features, swapped identities, deformed hands, extra fingers or limbs, blur, artifacts, text, logos, and watermarks.",
].join("\n");

const animeQualityRules = [
  "Render the entire requested scene as a polished 2D anime illustration with clean line art, deliberate cel shading, and expressive but coherent color design. Stylize the people without replacing them: preserve the exact number of people, each person's recognizable likeness, face shape, hairstyle, expression, body type, pose, position, and group arrangement. Do not leave some people photorealistic while turning others into drawings. Do not add franchise characters, logos, or readable text unless explicitly requested.",
].join("\n");

export async function buildImagePrompt(style: string, customPrompt?: string): Promise<string> {
  const styleId = isPhotoStyleId(style) ? style : "retrato-cinematografico";
  const normalizedCustomPrompt = normalizeCustomPrompt(customPrompt);
  const presetPrompt = getPresetPrompt(styleId, Boolean(normalizedCustomPrompt));
  const selectedPrompt = composeSelectedPrompt(presetPrompt, normalizedCustomPrompt);
  const selectedQualityRules = normalizedCustomPrompt && /anime|naruto|one piece|dragon ball|sailor moon|pokemon|pok[eé]mon|demon slayer|my hero academia|jujutsu|attack on titan|haikyu|jojo|evangelion|fullmetal alchemist|totoro|chihiro|sword art online|one punch man|black clover|death note/i.test(normalizedCustomPrompt)
    ? animeQualityRules
    : photorealisticQualityRules;
  const effectRules = THEMED_SCENE_STYLE_IDS.has(styleId)
    ? themedSceneRules
    : styleId === "retrato-cinematografico"
      ? "This preset may adjust color grading, gentle lighting, and clothing as specified. Preserve each person's original outfit category and coverage; do not redesign the scene."
      : styleId === "prompt-personalizado"
        ? customStyleRules
        : localizedStyleRules;

  return [
    globalPreservationRules,
    effectRules,
    selectedPrompt ? `Requested effect:\n${selectedPrompt}` : "Make no stylistic changes; return a faithful version of the source photo.",
    selectedQualityRules,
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
