const RANDOM_FUNNY_PROMPTS = [
  "Transforme todas as pessoas em jurados de um campeonato mundial de caretas, com roupas de gala exageradas e um palco cheio de trofeus absurdos.",
  "Coloque todas as pessoas como chefs de um restaurante que serve sobremesas do tamanho de uma banheira, com uniformes coloridos e uma cozinha caotica e divertida.",
  "Transforme todas as pessoas em exploradores de uma floresta de plantas gigantes, com roupas de aventura cheias de bolsos e um cenario fantastico.",
  "Crie uma reuniao de trabalho no fundo do mar: vista todas as pessoas com roupas sociais adaptadas para mergulho e mostre peixes curiosos ao redor.",
  "Transforme todas as pessoas em uma banda de garagem formada por cientistas malucos, com jalecos customizados, instrumentos divertidos e um laboratorio virando palco.",
  "Coloque todas as pessoas em uma competicao de jardinagem em Marte, usando macacoes espaciais coloridos e cuidando de vasos com plantas alienigenas engraçadas.",
  "Transforme todas as pessoas em detetives investigando o desaparecimento de um abacaxi, com sobretudo, lupa e uma sala de investigacao teatral.",
  "Crie uma festa de aniversario para um polvo gigante: vista todas as pessoas com roupas de festa nautica e decore o salao submarino com baloes e algas.",
  "Transforme todas as pessoas em professores de uma escola para pinguins, com roupas academicas divertidas e uma sala de aula gelada cheia de pequenos quadros.",
  "Coloque todas as pessoas em um telejornal transmitido por alienigenas, com ternos coloridos, bancada futurista e criaturas curiosas como equipe de estudio.",
  "Transforme todas as pessoas em astronautas fazendo um piquenique na Lua, com trajes espaciais abertos no rosto, toalha xadrez e lanches flutuando ao fundo.",
  "Crie uma feira medieval de invenções completamente inuteis: vista todas as pessoas como inventores medievais e encha o cenario com engenhocas absurdas.",
  "Transforme todas as pessoas em funcionarios de um escritorio administrado por gatos, com roupas sociais e gatos usando gravatinhas em pequenas mesas.",
  "Coloque todas as pessoas como artistas de um circo intergalactico, com figurinos brilhantes, luzes coloridas e planetas como parte do cenario.",
  "Transforme todas as pessoas em guias de um museu de dinossauros muito educados, com roupas de explorador e esqueletos gigantes ao fundo.",
  "Crie uma discoteca dos anos 1970 dentro de uma nave espacial, com roupas disco metalizadas, bolas espelhadas e janelas mostrando as estrelas.",
  "Transforme todas as pessoas em padeiros de uma confeitaria nas nuvens, com aventais divertidos, doces flutuantes e um ceu cor-de-rosa ao fundo.",
  "Coloque todas as pessoas em uma academia onde os treinadores sao patos, com roupas esportivas exageradas, pesos coloridos e patos de faixa na cabeca.",
  "Transforme todas as pessoas em nobres de um reino governado por cogumelos, com capas elegantes, coroas divertidas e um castelo fantastico ao fundo.",
  "Crie um rodeio na Lua: vista todas as pessoas com roupas de cowboy espacial e mostre um rodeio cenografico de robozinhos, sem perigo ou violencia.",
  "Transforme todas as pessoas em passageiros de um trem de luxo atravessando um deserto de doces, com roupas de viagem elegantes e paisagem surreal pelas janelas.",
  "Coloque todas as pessoas em uma ilha feita de brinquedos inflaveis gigantes, com roupas de ferias coloridas, palmeiras e um mar azul brilhante.",
  "Transforme todas as pessoas em alquimistas preparando pocoes coloridas numa cozinha de laboratorio, com aventais estampados e frascos borbulhantes ao fundo.",
  "Crie um supermercado do ano 3000: vista todas as pessoas como clientes e funcionarios futuristas, com carrinhos voadores e prateleiras holograficas.",
  "Transforme todas as pessoas em participantes de um baile real submarino, com roupas de gala inspiradas no oceano e um salao elegante sob o mar.",
  "Coloque todas as pessoas em uma vila de brinquedo gigante, com roupas de exploradores em miniatura e casas coloridas enormes ao redor.",
  "Transforme todas as pessoas em uma expedicao por uma biblioteca de livros gigantes, com roupas de aventureiro e pilhas de livros maiores que predios.",
  "Crie uma olimpíada de danca para robos e humanos: vista todas as pessoas com roupas esportivas futuristas e um estadio cheio de luzes engraçadas.",
  "Transforme todas as pessoas em entregadores de pizza em uma cidade de nuvens, com uniformes alegres, bicicletas voadoras e caixas de pizza empilhadas.",
  "Coloque todas as pessoas em um concurso de moda para viajantes do tempo, com roupas que misturam epocas de forma extravagante e um cenario com relogios gigantes.",
  "Transforme todas as pessoas em arqueologos que descobriram uma civilizacao de brinquedos, com roupas de exploracao e pecas coloridas espalhadas pelo sitio.",
  "Crie uma cafeteria para fantasmas simpaticos: vista todas as pessoas com roupas vintage e mostre fantasminhas servindo chocolate quente em um cafe aconchegante.",
  "Transforme todas as pessoas em maestros de uma orquestra de legumes, com roupas de concerto e instrumentos feitos de vegetais em um palco divertido.",
  "Coloque todas as pessoas em uma escola de pilotagem de tapetes voadores, com roupas de pilotos fantasticas e um patio suspenso entre nuvens.",
  "Transforme todas as pessoas em salva-vidas de uma praia para sereias, com roupas de verao coloridas e um posto de salvamento em formato de concha.",
  "Crie uma conferencia de inventores tentando construir a maquina mais inutil do mundo, com roupas de cientista criativas e prototipos absurdos ao fundo.",
  "Transforme todas as pessoas em apresentadores de um programa de culinaria para extraterrestres, com aventais brilhantes e ingredientes espaciais na bancada.",
  "Coloque todas as pessoas em uma corrida de carrinhos de supermercado em uma pista de parque de diversoes, com roupas de pilotos e clima de campeonato amigavel.",
  "Transforme todas as pessoas em fotografos de uma expedicao para registrar nuvens com formatos engraçados, com coletes cheios de bolsos e ceu dramaticamente colorido.",
  "Crie uma festa do pijama intergalactica: vista todas as pessoas com pijamas divertidos e mostre uma cabine espacial aconchegante com planetas pela janela.",
];

const RANDOM_ANIME_PROMPTS = [
  "Recrie o cenário e as roupas de todas as pessoas com a estética de Naruto: vila ninja entre montanhas, uniformes shinobi coloridos, faixas de testa sem símbolos legíveis e energia de treinamento; mantenha cada rosto reconhecível.",
  "Leve a foto para uma aventura inspirada em One Piece: convés de navio pirata sob céu tropical, casacos de capitão, faixas e roupas de marinheiro aventureiro; use cores vivas e não adicione personagens conhecidos.",
  "Transforme a cena em um torneio inspirado em Dragon Ball: arena marcial entre montanhas, uniformes de treino laranja e azul, aura luminosa discreta ao fundo; mantenha a anatomia natural e os rostos identificáveis.",
  "Use a atmosfera de Sailor Moon: noite de Tóquio, lua enorme, luzes mágicas e figurinos de guardiões celestiais elegantes; mantenha as pessoas reconhecíveis e não acrescente personagens da série.",
  "Crie uma aventura inspirada em Pokémon: trilha colorida, centro de treinamento ao fundo e roupas de treinadores com mochilas e bonés originais; inclua apenas criaturas pequenas e amigáveis ao fundo, sem substituir ninguém.",
  "Aplique a atmosfera de Demon Slayer: vila japonesa histórica ao entardecer, lanternas e haoris estampados sobre uniformes de caçadores; use efeitos de água e fogo apenas como luz abstrata, sem violência nem personagens conhecidos.",
  "Transforme a foto em uma academia de heróis inspirada em My Hero Academia: campus moderno, uniformes escolares heroicos originais e detalhes de superpoderes somente no cenário; preserve os rostos e não crie personagens da franquia.",
  "Crie um ambiente sobrenatural inspirado em Jujutsu Kaisen: escola contemporânea à noite, talismãs gráficos sem texto legível e uniformes escuros com detalhes coloridos; efeitos místicos ficam no fundo e todos continuam reconhecíveis.",
  "Use a estética de Spy x Family: sala de estar elegante de espionagem cômica, roupas refinadas de agentes secretos e paleta verde, rosa e dourada; não adicione personagens conhecidos nem esconda rostos.",
  "Leve a foto para uma cidade murada inspirada em Attack on Titan: uniformes originais de exploradores com capas curtas e equipamento cenográfico discreto, muralhas ao fundo e céu dramático; sem violência, armas ou personagens da série.",
  "Transforme o cenário em um ginásio escolar inspirado em Haikyu!!: quadra de vôlei, arquibancada e uniformes esportivos originais em laranja e preto; mantenha as poses atuais e não invente bolas nas mãos.",
  "Aplique uma estética inspirada em JoJo's Bizarre Adventure: rua urbana teatral, cores saturadas, luz recortada e figurinos de moda extravagante com poses preservadas; não altere anatomia nem acrescente personagens da obra.",
  "Crie uma estação futurista inspirada em Evangelion: hangar tecnológico monumental, luzes de alerta e macacões de piloto originais em roxo, verde e laranja; não coloque pessoas dentro de robôs e mantenha todos os rostos visíveis.",
  "Use uma aventura alquímica inspirada em Fullmetal Alchemist: cidade industrial europeia, biblioteca e engrenagens ao fundo, casacos militares originais e detalhes alquímicos gráficos sem símbolos legíveis; sem armas ou personagens conhecidos.",
  "Transforme o ambiente em uma floresta acolhedora inspirada em Meu Amigo Totoro: trilha rural, árvores enormes, chuva suave e roupas de passeio japonesas; criaturas da floresta podem aparecer pequenas ao fundo, sem substituir as pessoas.",
  "Crie um banho público fantástico inspirado em A Viagem de Chihiro: arquitetura de madeira iluminada por lanternas, vapor colorido e roupas tradicionais de trabalho; figuras mágicas ficam ao fundo e não cobrem ninguém.",
  "Leve a foto para uma cidade de realidade virtual inspirada em Sword Art Online: torres digitais, céu azul luminoso e roupas originais de aventureiros com detalhes de jogo; não use logotipos nem esconda os rostos.",
  "Transforme a cena em um retrato de heróis inspirado em One Punch Man: cidade cômica com prédios ao fundo e uniformes originais de super-herói, com cores fortes e capa simples; preserve o grupo e não adicione personagens da série.",
  "Crie um reino mágico inspirado em Black Clover: praça de pedra, livros de magia e capas de cavaleiros mágicos originais; efeitos de magia colorida ficam atrás das pessoas e todos permanecem reconhecíveis.",
  "Aplique a atmosfera de Death Note: cidade noturna chuvosa, luzes urbanas frias, roupas elegantes de investigação e caderno fechado como detalhe de cenário; sem nomes, textos legíveis ou personagens conhecidos.",
];

let previousPromptIndex = -1;
let previousAnimePromptIndex = -1;

export function getRandomFunnyPrompt(): string {
  previousPromptIndex = getNextIndex(RANDOM_FUNNY_PROMPTS.length, previousPromptIndex);
  return RANDOM_FUNNY_PROMPTS[previousPromptIndex];
}

export function getRandomAnimePrompt(): string {
  previousAnimePromptIndex = getNextIndex(RANDOM_ANIME_PROMPTS.length, previousAnimePromptIndex);
  return `Converta a foto inteira em uma ilustracao 2D de anime, com line art limpo, cel shading e cores expressivas. Mantenha cada pessoa original presente, separada e reconhecivel. Tema: ${RANDOM_ANIME_PROMPTS[previousAnimePromptIndex]}`;
}

function getNextIndex(length: number, previousIndex: number): number {
  let nextIndex = Math.floor(Math.random() * length);
  if (length > 1 && nextIndex === previousIndex) {
    nextIndex = (nextIndex + 1 + Math.floor(Math.random() * (length - 1))) % length;
  }
  return nextIndex;
}
