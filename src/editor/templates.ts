import type { PhotoTemplate } from "../types";

export const PRESERVE_ALL_PEOPLE_INSTRUCTION =
  "Edite a foto original. Antes de editar, identifique todas as pessoas visiveis, inclusive as pequenas, distantes, ao fundo, nas bordas ou parcialmente encobertas. Nao ignore ninguem: preserve exatamente a quantidade de pessoas e mantenha cada uma presente, separada, visivel e reconhecivel. Nunca apague, oculte, substitua, funda ou corte uma pessoa, mesmo que nao seja o assunto principal. Preserve identidade, rosto, corpo, pose, posicao e area visivel. Em grupo, aplique o efeito solicitado a todas as pessoas, salvo se o usuario indicar claramente uma pessoa ou grupo especifico. Se qualquer instrucao entrar em conflito com manter todas as pessoas, manter todas prevalece. Preserve o enquadramento e tudo que nao foi explicitamente pedido. Nao adivinhe pedidos ambiguos.";

function stylePrompt(instruction: string): string {
  return buildFinalPrompt(instruction);
}

export function buildFinalPrompt(stylePromptText: string, customPrompt?: string): string {
  const prompt = (customPrompt?.trim() || stylePromptText.trim()).replace(/\s+/g, " ");
  return `${prompt} ${PRESERVE_ALL_PEOPLE_INSTRUCTION}`;
}

function makeTemplate(
  id: PhotoTemplate["id"],
  name: string,
  description: string,
  promptInstruction: string,
  label: string,
  colors: string[],
  accent: string,
): PhotoTemplate {
  return {
    id,
    name,
    title: name,
    description,
    prompt: stylePrompt(promptInstruction),
    background: { colors, accent },
    frame: { color: accent, width: 13, radius: 28, inset: 44 },
    text: { label, color: "#f7fbff", shadowColor: accent },
    filter: { contrast: 1.14, saturation: 1.12, brightness: 1.04, vignette: 0.34, glow: true },
  };
}

export const PHOTO_TEMPLATES: PhotoTemplate[] = [
  makeTemplate(
    "cyberpunk-profissional",
    "Cyberpunk Profissional",
    "Personagens futuristas com neon e visual cinematografico.",
    "Crie um fundo cyberpunk profissional com neon discreto. Troque a roupa de cada pessoa por streetwear cyberpunk elegante e realista, com detalhes futuristas sutis. Mantenha os rostos fotorealistas.",
    "CYBERPUNK",
    ["#030712", "#111827", "#38e8ff"],
    "rgba(56, 232, 255, 0.92)",
  ),
  makeTemplate(
    "executivo-tech",
    "Executivo Tech",
    "Profissionais de tecnologia em ambiente moderno de inovacao.",
    "Crie um escritorio moderno de tecnologia com iluminacao corporativa suave. Vista cada pessoa com roupa profissional contemporanea de tecnologia, como blazer ou smart casual refinado.",
    "TECH",
    ["#07111f", "#12324a", "#6dffb3"],
    "rgba(109, 255, 179, 0.9)",
  ),
  makeTemplate(
    "gamer-neon",
    "Gamer Neon",
    "Cenario gamer neon com clima de e-sports.",
    "Crie um ambiente gamer organizado com luzes RGB discretas. Vista cada pessoa com roupa gamer ou esports elegante e coordenada. Mantenha rostos visiveis e nao coloque objetos na frente delas.",
    "GAMER",
    ["#09090b", "#312e81", "#ef4444"],
    "rgba(244, 63, 94, 0.92)",
  ),
  makeTemplate(
    "robotica-industria40",
    "Robotica / Industria 4.0",
    "Laboratorio tecnologico com robos e paineis digitais.",
    "Crie um laboratorio de robotica e Industria 4.0 com poucas maquinas e paineis. Vista cada pessoa com roupa limpa e realista de laboratorio ou trabalho tecnico.",
    "IND 4.0",
    ["#061015", "#0f766e", "#22d3ee"],
    "rgba(34, 211, 238, 0.92)",
  ),
  makeTemplate(
    "astronauta",
    "Astronauta",
    "Trajes espaciais em uma base futurista.",
    "Em cada pessoa visivel, troque somente a roupa visivel por um traje espacial realista, sem cobrir o rosto. Preserve o fundo e a posicao de cada pessoa.",
    "ASTRO",
    ["#020617", "#1e1b4b", "#38bdf8"],
    "rgba(165, 243, 252, 0.9)",
  ),
  makeTemplate(
    "super-heroi-tecnologico",
    "Super-heroi Tecnologico",
    "Armaduras futuristas e fundo epico cinematografico.",
    "Crie uma atmosfera de heroi tecnologico com luz cinematografica. Vista cada pessoa com uma roupa original e elegante de heroi tecnologico, com armadura sutil; sem mascaras, logos ou rosto coberto. Preserve poses e posicoes.",
    "HERO",
    ["#111827", "#1d4ed8", "#facc15"],
    "rgba(250, 204, 21, 0.9)",
  ),
  makeTemplate(
    "anime-tech",
    "Anime Tech",
    "Personagens de anime com tema tecnologico.",
    "Crie um ambiente tecnologico com cores vibrantes inspiradas em anime. Vista cada pessoa com roupa anime-tech elegante, mantendo pessoas e rostos totalmente fotorealistas.",
    "ANIME",
    ["#18181b", "#7e22ce", "#22d3ee"],
    "rgba(216, 180, 254, 0.9)",
  ),
  makeTemplate(
    "ska-tech-hub-inovacao",
    "SKA Tech Hub / Inovacao",
    "Experiencia de inovacao com realidade virtual e industria digital.",
    "Crie um hub de inovacao com poucos elementos de VR, impressao 3D e automacao. Vista cada pessoa com roupa smart casual contemporanea de uma empresa de tecnologia.",
    "SKA TECH",
    ["#052e16", "#0f766e", "#6dffb3"],
    "rgba(109, 255, 179, 0.92)",
  ),
  makeTemplate(
    "retrato-cinematografico",
    "Retrato Cinematografico",
    "Melhora profissional de luz, contraste, nitidez e cores.",
    "Aplique correcao suave de luz e cores cinematograficas. Ajuste a roupa de cada pessoa para um visual elegante de retrato cinematografico, mantendo o tipo geral e a cobertura da roupa original. Preserve enquadramento e composicao.",
    "CINEMA",
    ["#111827", "#334155", "#e5e7eb"],
    "rgba(203, 213, 225, 0.86)",
  ),
  makeTemplate(
    "prompt-personalizado",
    "Prompt personalizado",
    "Use uma instrucao escrita na hora.",
    "Use o prompt personalizado informado pelo usuario.",
    "CUSTOM",
    ["#0f172a", "#3b0764", "#6dffb3"],
    "rgba(109, 255, 179, 0.9)",
  ),
  makeTemplate(
    "careca",
    "Careca",
    "Versao divertida sem cabelo, mantendo o rosto reconhecivel.",
    "Em cada pessoa visivel, remova somente o cabelo do couro cabeludo para criar uma aparencia naturalmente careca. Preserve sobrancelhas, barba, rosto, roupas, fundo e posicoes.",
    "CARECA MODE",
    ["#111827", "#334155", "#fbbf24"],
    "rgba(251, 191, 36, 0.92)",
  ),
  makeTemplate(
    "barba",
    "Barba",
    "Barba cheia, visual forte e estilo marcante.",
    "Em cada pessoa visivel, adicione somente uma barba cheia e natural. Preserve o restante do rosto, cabelo, roupas, fundo e posicoes.",
    "BARBA",
    ["#0f172a", "#3f2d20", "#d97706"],
    "rgba(217, 119, 6, 0.92)",
  ),
  makeTemplate(
    "bigode",
    "Bigode",
    "Bigode exagerado com cara de foto divertida.",
    "Em cada pessoa visivel, adicione somente um bigode estiloso. Preserve o restante do rosto, cabelo, roupas, fundo e posicoes.",
    "BIGODE",
    ["#18181b", "#3f3f46", "#eab308"],
    "rgba(234, 179, 8, 0.92)",
  ),
  makeTemplate(
    "cowboy",
    "Cowboy",
    "Chapeu, jaqueta western e clima de faroeste.",
    "Em cada pessoa visivel, troque somente a roupa visivel por uma roupa de cowboy. Nao adicione chapeu se cobrir o rosto. Preserve o fundo e as posicoes.",
    "COWBOY",
    ["#1c1917", "#7c2d12", "#f97316"],
    "rgba(249, 115, 22, 0.9)",
  ),
  makeTemplate(
    "viking",
    "Viking",
    "Visual nordico, capa e atmosfera epica.",
    "Em cada pessoa visivel, troque somente a roupa visivel por uma roupa nordica discreta. Nao mude o cabelo nem adicione capacete. Preserve o fundo e as posicoes.",
    "VIKING",
    ["#0f172a", "#1e3a5f", "#94a3b8"],
    "rgba(103, 232, 249, 0.86)",
  ),
  makeTemplate(
    "rockstar",
    "Rockstar",
    "Jaqueta, palco, luzes e atitude de show.",
    "Em cada pessoa visivel, troque somente a roupa visivel por uma roupa de rock. Preserve poses, fundo e posicoes; nao adicione instrumentos na frente delas.",
    "ROCKSTAR",
    ["#09090b", "#3b0764", "#ef4444"],
    "rgba(244, 63, 94, 0.92)",
  ),
  makeTemplate(
    "detetive",
    "Detetive",
    "Casaco, misterio e clima investigativo.",
    "Em cada pessoa visivel, troque somente a roupa visivel por um sobretudo de detetive. Nao adicione chapeus nem cubra rostos. Preserve fundo e posicoes.",
    "DETETIVE",
    ["#111827", "#374151", "#a16207"],
    "rgba(250, 204, 21, 0.8)",
  ),
  makeTemplate(
    "mafioso",
    "Chefao",
    "Terno classico, pose imponente e clima elegante.",
    "Em cada pessoa visivel, troque somente a roupa visivel por um terno elegante. Preserve poses, fundo e posicoes. Mantenha o tom amigavel e sem violencia.",
    "CHEFAO",
    ["#0c0a09", "#292524", "#991b1b"],
    "rgba(252, 165, 165, 0.84)",
  ),
  makeTemplate(
    "pirata",
    "Pirata",
    "Aventura no mar, lenco e casaco divertido.",
    "Em cada pessoa visivel, troque somente a roupa visivel por uma fantasia nautica de pirata. Nao cubra rostos. Preserve fundo e posicoes.",
    "PIRATA",
    ["#082f49", "#075985", "#f59e0b"],
    "rgba(253, 230, 138, 0.9)",
  ),
  makeTemplate(
    "lutador",
    "Lutador",
    "Energia esportiva, luvas e clima de campeonato.",
    "Em cada pessoa visivel, troque somente a roupa visivel por roupa esportiva segura. Sem armas, ferimentos ou violencia. Preserve fundo e posicoes.",
    "CAMPEAO",
    ["#111827", "#7f1d1d", "#f97316"],
    "rgba(251, 113, 133, 0.9)",
  ),
  makeTemplate(
    "professor-maluco",
    "Professor maluco",
    "Oculos, quadro cheio de ideias e cabelo baguncado.",
    "Em cada pessoa visivel, adicione somente oculos simples e roupa de professor. Nao mude cabelos nem expressoes. Preserve fundo e posicoes.",
    "PROFESSOR",
    ["#052e16", "#166534", "#bef264"],
    "rgba(190, 242, 100, 0.86)",
  ),
  makeTemplate(
    "cientista-doido",
    "Cientista doido",
    "Jaleco, laboratorio e energia de experimento.",
    "Em cada pessoa visivel, troque somente a roupa visivel por um jaleco limpo. Preserve cabelos, rostos, expressoes, fundo e posicoes.",
    "CIENCIA!",
    ["#042f2e", "#0f766e", "#22d3ee"],
    "rgba(94, 234, 212, 0.92)",
  ),
  makeTemplate(
    "lenhador",
    "Lenhador",
    "Camisa xadrez, barba e clima de floresta.",
    "Em cada pessoa visivel, troque somente a roupa visivel por uma camisa xadrez simples. Nao adicione barbas nem mude o fundo ou as posicoes.",
    "LENHADOR",
    ["#052e16", "#365314", "#ca8a04"],
    "rgba(250, 204, 21, 0.86)",
  ),
  makeTemplate(
    "senhor",
    "Estilo velho",
    "Versao mais velha, simpatica e reconhecivel.",
    "Em cada pessoa visivel, crie uma versao sutilmente mais velha com cabelo grisalho e linhas naturais. Preserve identidades, expressoes e composicao.",
    "SENHOR",
    ["#1f2937", "#64748b", "#e5e7eb"],
    "rgba(203, 213, 225, 0.86)",
  ),
  makeTemplate(
    "futurista",
    "Futurista neon",
    "Neon, hologramas e visual tecnologico.",
    "Crie um ambiente futurista com iluminacao neon suave. Vista cada pessoa com roupa futurista elegante e plausivel, com detalhes tecnologicos discretos, sem armadura volumosa.",
    "NEON TECH",
    ["#03070d", "#0b3040", "#38e8ff"],
    "rgba(247, 251, 255, 0.78)",
  ),
  makeTemplate(
    "robo",
    "Robo / ciborgue",
    "Detalhes metalicos, circuitos e tecnologia.",
    "Em cada pessoa visivel, adicione detalhes metalicos discretos somente nas bordas externas do corpo ou roupa. Mantenha rostos humanos e inalterados; preserve fundo e posicoes.",
    "CIBORGUE",
    ["#020617", "#1e293b", "#22d3ee"],
    "rgba(103, 232, 249, 0.88)",
  ),
  makeTemplate(
    "rei",
    "Rei / nobre",
    "Coroa, capa e retrato real divertido.",
    "Em cada pessoa visivel, adicione uma coroa pequena e troque somente a roupa visivel por uma capa. Nao cubra rostos; preserve fundo e posicoes.",
    "REALEZA",
    ["#1e1b4b", "#7e22ce", "#facc15"],
    "rgba(253, 230, 138, 0.92)",
  ),
  makeTemplate(
    "fazendeiro",
    "Fazendeiro",
    "Chapeu de palha, campo e clima bem-humorado.",
    "Em cada pessoa visivel, troque somente a roupa visivel por uma camisa simples de fazendeiro. Nao adicione chapeus nem mude o fundo ou as posicoes.",
    "FAZENDA",
    ["#14532d", "#65a30d", "#facc15"],
    "rgba(253, 230, 138, 0.88)",
  ),
];

type ExtraStyleDefinition = {
  id: PhotoTemplate["id"];
  name: string;
  description: string;
  instruction: string;
  label: string;
  colors: string[];
  accent: string;
};

const EXTRA_STYLE_DEFINITIONS: ExtraStyleDefinition[] = [
  { id: "reality-show-cozinha", name: "Reality da Cozinha", description: "Chefes, aventais e uma cozinha caotica.", instruction: "Transforme o ambiente em uma cozinha de reality show divertida. Vista cada pessoa com um avental de chef bem diferente e colorido, preservando rostos, poses e todas as pessoas.", label: "CHEF!", colors: ["#451a03", "#c2410c", "#facc15"], accent: "rgba(250, 204, 21, 0.9)" },
  { id: "festa-pijama-alienigena", name: "Pijama Alienigena", description: "Festa do pijama em uma nave espacial.", instruction: "Crie uma festa do pijama aconchegante dentro de uma nave espacial. Vista cada pessoa com pijamas divertidos de estrelas e planetas; mantenha todos os rostos visiveis e reconheciveis.", label: "PIJAMA!", colors: ["#172554", "#6d28d9", "#67e8f9"], accent: "rgba(103, 232, 249, 0.9)" },
  { id: "escritorio-dos-gatos", name: "Escritorio dos Gatos", description: "Reuniao de trabalho com chefes felinos.", instruction: "Transforme o fundo em um escritorio divertido administrado por gatos. Vista as pessoas com roupa social descontraida e inclua gatos pequenos com gravatinhas ao fundo, sem cobrir ninguem.", label: "MIAU!", colors: ["#1e1b4b", "#4338ca", "#f0abfc"], accent: "rgba(240, 171, 252, 0.9)" },
  { id: "praia-espacial", name: "Praia Espacial", description: "Ferias na praia com planetas ao fundo.", instruction: "Crie uma praia futurista em outro planeta, com areia colorida, palmeiras alienigenas e planetas no ceu. Vista cada pessoa com roupa de ferias espacial colorida e mantenha os rostos desobstruidos.", label: "FERIAS!", colors: ["#0c4a6e", "#7c3aed", "#fb7185"], accent: "rgba(251, 113, 133, 0.9)" },
  { id: "reino-cogumelos", name: "Reino dos Cogumelos", description: "Nobreza em um reino fantastico e colorido.", instruction: "Leve a cena para um reino fantastico de cogumelos gigantes. Vista cada pessoa com roupa nobre colorida, capas e detalhes divertidos, mantendo aparencia humana e rostos reconheciveis.", label: "REINO!", colors: ["#3f0f46", "#7e22ce", "#fda4af"], accent: "rgba(253, 164, 175, 0.9)" },
  { id: "academia-patos", name: "Academia dos Patos", description: "Treino esportivo com treinadores improvaveis.", instruction: "Transforme o cenario em uma academia divertida onde patos pequenos sao treinadores. Vista cada pessoa com roupa esportiva colorida e inclua os patos ao fundo, sem esconder pessoas.", label: "QUACK!", colors: ["#14532d", "#15803d", "#fde047"], accent: "rgba(253, 224, 71, 0.9)" },
  { id: "cafe-submarino", name: "Cafe Submarino", description: "Uma cafeteria aconchegante no fundo do mar.", instruction: "Crie uma cafeteria aconchegante no fundo do mar, com janelas mostrando peixes e corais. Vista cada pessoa com roupa de cafe elegante adaptada ao tema submarino, mantendo todos visiveis.", label: "CAFE!", colors: ["#083344", "#0e7490", "#67e8f9"], accent: "rgba(103, 232, 249, 0.9)" },
  { id: "circo-galactico", name: "Circo Galactico", description: "Artistas circenses viajando pelo espaco.", instruction: "Transforme o fundo em um circo intergalactico com tendas luminosas e planetas. Vista cada pessoa com figurino circense espacial alegre, sem mascaras ou acessorios que cubram rostos.", label: "UAAU!", colors: ["#312e81", "#7e22ce", "#f472b6"], accent: "rgba(244, 114, 182, 0.9)" },
  { id: "feira-medieval", name: "Feira Medieval", description: "Inventores e barracas em uma feira fantastica.", instruction: "Crie uma feira medieval colorida com barracas e engenhocas curiosas. Vista cada pessoa com roupas de artesao ou viajante medieval, sem armas e sem cobrir os rostos.", label: "FEIRA!", colors: ["#422006", "#92400e", "#fbbf24"], accent: "rgba(251, 191, 36, 0.9)" },
  { id: "detetives-abacaxi", name: "Detetives do Abacaxi", description: "Investigacao tropical cheia de pistas absurdas.", instruction: "Transforme a cena em um escritorio de detetives investigando o sumico de um abacaxi. Vista cada pessoa com sobretudo divertido e inclua pistas tropicais ao fundo, sem alterar poses nem esconder ninguem.", label: "PISTA!", colors: ["#292524", "#57534e", "#facc15"], accent: "rgba(250, 204, 21, 0.9)" },
  { id: "banda-robos", name: "Banda de Robos", description: "Show musical de uma banda tecnologica.", instruction: "Crie um palco musical futurista com luzes e amplificadores ao fundo. Vista cada pessoa como integrante de uma banda de robos, com jaquetas metalizadas e detalhes de circuito, mantendo rostos humanos e visiveis.", label: "ROCK BOT", colors: ["#111827", "#1d4ed8", "#22d3ee"], accent: "rgba(34, 211, 238, 0.9)" },
  { id: "confeitaria-nuvens", name: "Confeitaria nas Nuvens", description: "Doces, aventais e um ceu cor-de-rosa.", instruction: "Transforme o cenario em uma confeitaria sobre as nuvens, com doces coloridos ao fundo. Vista cada pessoa com avental de confeiteiro alegre e mantenha todos os rostos reconheciveis.", label: "DOCE!", colors: ["#7e22ce", "#db2777", "#fbcfe8"], accent: "rgba(251, 207, 232, 0.9)" },
  { id: "museu-dinossauros", name: "Museu dos Dinossauros", description: "Expedicao entre esqueletos gigantes.", instruction: "Leve a cena para um museu de historia natural com esqueletos de dinossauro gigantes ao fundo. Vista cada pessoa como explorador ou guia do museu, sem adicionar objetos na frente delas.", label: "DINOS!", colors: ["#365314", "#4d7c0f", "#facc15"], accent: "rgba(250, 204, 21, 0.9)" },
  { id: "rodeio-lunar", name: "Rodeio Lunar", description: "Cowboys espaciais em uma arena amigavel.", instruction: "Crie uma arena de rodeio na Lua com poeira prateada e luz da Terra ao fundo. Vista cada pessoa como cowboy espacial com roupa western e detalhes de traje lunar, sem violencia e sem cobrir rostos.", label: "LUA!", colors: ["#172554", "#334155", "#c4b5fd"], accent: "rgba(196, 181, 253, 0.9)" },
  { id: "trem-deserto", name: "Trem no Deserto", description: "Passageiros elegantes em uma viagem surreal.", instruction: "Transforme o fundo em um vagao de luxo atravessando um deserto dourado surreal. Vista cada pessoa com roupa elegante de viagem e preserve a composicao do grupo.", label: "PROXIMA!", colors: ["#451a03", "#a16207", "#fde68a"], accent: "rgba(253, 230, 138, 0.9)" },
  { id: "ilha-inflaveis", name: "Ilha Inflavel", description: "Ferias tropicais em um mundo de brinquedos.", instruction: "Crie uma ilha tropical divertida com brinquedos inflaveis gigantes ao fundo. Vista cada pessoa com roupa de verao colorida e mantenha todas as pessoas intactas e visiveis.", label: "ILHA!", colors: ["#155e75", "#0891b2", "#fb923c"], accent: "rgba(251, 146, 60, 0.9)" },
  { id: "laboratorio-pocoes", name: "Laboratorio de Pocoes", description: "Cientistas preparando misturas coloridas.", instruction: "Transforme o cenario em um laboratorio de pocoes coloridas, com frascos borbulhantes ao fundo. Vista cada pessoa com roupa de cientista fantastico e avental divertido, sem cobrir rostos.", label: "PLOFT!", colors: ["#14532d", "#6d28d9", "#86efac"], accent: "rgba(134, 239, 172, 0.9)" },
  { id: "supermercado-futuro", name: "Supermercado do Futuro", description: "Compras futuristas com carrinhos voadores.", instruction: "Crie um supermercado futurista com prateleiras holograficas e carrinhos voadores ao fundo. Vista cada pessoa com roupa casual tecnologica e preserve rostos e posicoes.", label: "OFERTA!", colors: ["#164e63", "#0369a1", "#67e8f9"], accent: "rgba(103, 232, 249, 0.9)" },
  { id: "telejornal-alienigena", name: "Telejornal Alienigena", description: "Apresentadores em um estudio interplanetario.", instruction: "Transforme a cena em um estudio de telejornal alienigena com planeta pela janela. Vista cada pessoa com terno colorido de apresentador futurista; alienigenas podem aparecer apenas como equipe ao fundo.", label: "AO VIVO", colors: ["#172554", "#1d4ed8", "#f472b6"], accent: "rgba(244, 114, 182, 0.9)" },
  { id: "danca-pinguins", name: "Danca dos Pinguins", description: "Campeonato de danca no gelo.", instruction: "Crie uma pista de danca no gelo com pinguins pequenos usando gravatas-borboleta ao fundo. Vista cada pessoa com roupa de gala divertida e preserve exatamente as poses originais.", label: "DANCE!", colors: ["#0f172a", "#334155", "#7dd3fc"], accent: "rgba(125, 211, 252, 0.9)" },
  { id: "disco-anos-70", name: "Disco Anos 70", description: "Brilho, cores e pista de danca retro.", instruction: "Transforme o ambiente em uma discoteca dos anos 1970 com bola espelhada e luzes coloridas. Vista cada pessoa com roupa disco retro, brilhante e elegante, mantendo rostos visiveis.", label: "DISCO", colors: ["#581c87", "#be185d", "#fbbf24"], accent: "rgba(251, 191, 36, 0.9)" },
  { id: "jardim-marte", name: "Jardim em Marte", description: "Jardineiros espaciais cultivando flores alienigenas.", instruction: "Crie um jardim marciano com flores alienigenas, domos e o horizonte vermelho. Vista cada pessoa com macacao de jardineiro espacial colorido, mantendo os rostos desobstruidos.", label: "MARS GARDEN", colors: ["#7c2d12", "#c2410c", "#86efac"], accent: "rgba(134, 239, 172, 0.9)" },
  { id: "baile-submarino", name: "Baile Submarino", description: "Elegancia de gala no fundo do oceano.", instruction: "Transforme o fundo em um salao de baile submarino com corais iluminados e peixes ao longe. Vista cada pessoa com roupa de gala inspirada no oceano, sem mudar rostos nem poses.", label: "GALA!", colors: ["#082f49", "#155e75", "#a5f3fc"], accent: "rgba(165, 243, 252, 0.9)" },
  { id: "reuniao-marciana", name: "Reuniao em Marte", description: "Executivos espaciais em uma reuniao curiosa.", instruction: "Crie uma sala de reuniao em Marte com janelas para o planeta vermelho e um robo assistente ao fundo. Vista cada pessoa com roupa social futurista e preserve o grupo original.", label: "REUNIAO", colors: ["#431407", "#9a3412", "#fdba74"], accent: "rgba(253, 186, 116, 0.9)" },
  { id: "vila-brinquedo", name: "Vila de Brinquedo", description: "Exploradores em uma vila colorida gigante.", instruction: "Transforme o cenario em uma vila de brinquedo colorida em escala gigante. Vista cada pessoa como explorador em miniatura com roupa alegre e mantenha a aparencia realista das pessoas.", label: "MINI!", colors: ["#164e63", "#0e7490", "#f0abfc"], accent: "rgba(240, 171, 252, 0.9)" },
  { id: "expedicao-gigantes", name: "Expedicao Gigante", description: "Aventura entre livros e objetos enormes.", instruction: "Crie uma expedicao em uma biblioteca fantastica onde livros e objetos comuns sao gigantes. Vista cada pessoa com roupa de aventureiro e mantenha todas as pessoas e suas proporcoes originais.", label: "GIGANTE!", colors: ["#422006", "#78350f", "#fcd34d"], accent: "rgba(252, 211, 77, 0.9)" },
];

PHOTO_TEMPLATES.push(...EXTRA_STYLE_DEFINITIONS.map((style) => makeTemplate(
  style.id,
  style.name,
  style.description,
  style.instruction,
  style.label,
  style.colors,
  style.accent,
)));

export function getPhotoTemplate(id: string): PhotoTemplate {
  return PHOTO_TEMPLATES.find((template) => template.id === id) ?? PHOTO_TEMPLATES[0];
}
