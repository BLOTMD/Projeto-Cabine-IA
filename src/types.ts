export type AppScreen =
  | "home"
  | "camera"
  | "style-selection"
  | "processing"
  | "result"
  | "error";

export type CapturedPhoto = {
  dataUrl: string;
  createdAt: number;
};

export type PhotoStyleId =
  | "cyberpunk-profissional"
  | "executivo-tech"
  | "gamer-neon"
  | "robotica-industria40"
  | "futurista"
  | "super-heroi-tecnologico"
  | "anime-tech"
  | "ska-tech-hub-inovacao"
  | "retrato-cinematografico"
  | "prompt-personalizado"
  | "careca"
  | "barba"
  | "bigode"
  | "cowboy"
  | "viking"
  | "rockstar"
  | "astronauta"
  | "detetive"
  | "mafioso"
  | "pirata"
  | "lutador"
  | "professor-maluco"
  | "cientista-doido"
  | "lenhador"
  | "senhor"
  | "robo"
  | "rei"
  | "fazendeiro"
  | "reality-show-cozinha"
  | "festa-pijama-alienigena"
  | "escritorio-dos-gatos"
  | "praia-espacial"
  | "reino-cogumelos"
  | "academia-patos"
  | "cafe-submarino"
  | "circo-galactico"
  | "feira-medieval"
  | "detetives-abacaxi"
  | "banda-robos"
  | "confeitaria-nuvens"
  | "museu-dinossauros"
  | "rodeio-lunar"
  | "trem-deserto"
  | "ilha-inflaveis"
  | "laboratorio-pocoes"
  | "supermercado-futuro"
  | "telejornal-alienigena"
  | "danca-pinguins"
  | "disco-anos-70"
  | "jardim-marte"
  | "baile-submarino"
  | "reuniao-marciana"
  | "vila-brinquedo"
  | "expedicao-gigantes";

export type PhotoTemplate = {
  id: PhotoStyleId;
  name: string;
  title: string;
  description: string;
  prompt: string;
  background: {
    colors: string[];
    accent: string;
  };
  frame: {
    color: string;
    width: number;
    radius: number;
    inset: number;
  };
  text: {
    label: string;
    color: string;
    shadowColor: string;
  };
  filter: {
    grayscale?: number;
    contrast?: number;
    saturation?: number;
    brightness?: number;
    vignette?: number;
    glow?: boolean;
  };
};

export type AIStyle = PhotoTemplate;

export type LocalProcessingOptions = {
  includeDateTime?: boolean;
  outputSize?: "square" | "portrait" | "source";
  debugSegmentationMask?: boolean;
};

export type SegmenterResult = {
  mask?: ImageData;
  debugMaskDataUrl?: string;
  invertedMask?: boolean;
  width: number;
  height: number;
  didSegment: boolean;
  error?: string;
};

export type ProcessedPhotoResult = {
  originalImageUrl: string;
  processedImageUrl: string;
  downloadUrl: string;
  styleId: PhotoStyleId;
  style: PhotoTemplate;
  createdAt: string;
  segmentationUsed: boolean;
  aiGenerated?: boolean;
  warning?: string;
};

export type GeneratedImageResult = ProcessedPhotoResult & {
  generatedImageUrl: string;
  fallbackImageUrl: string;
  prompt: string;
};

export type PhotoHistoryItem = {
  id: string;
  url: string;
  createdAt: string;
  filename?: string;
};
