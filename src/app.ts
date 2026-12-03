import "../styles.css";
import { clearElement } from "./cleanup";
import { createCameraScreen, type CameraScreenController } from "./cameraScreen";
import { getTechnicalErrorMessage, getUserFacingErrorMessage, logApiConfiguration } from "./config/api";
import { createHomeScreen } from "./homeScreen";
import { incrementDevUsageCounter, mountDevUsageCounterPanel } from "./devUsageCounter";
import { processPhotoLocally } from "./processing/localPhotoProcessor";
import {
  showErrorState,
  showProcessingState,
  showResultState,
  showStyleSelectionState,
} from "./postPhotoScreen";
import { AI_STYLES } from "./styleSelector";
import { generateAiPhoto } from "./storage/generateAiPhoto";
import {
  clearSessionStorage,
  loadCapturedPhoto,
  loadGeneratedResult,
  saveCapturedPhoto,
  saveGeneratedResult,
} from "./storage";
import { blobToDataUrl, imageSourceToBlob } from "./storage/imageStore";
import { prepareImageForApi } from "./storage/prepareImageForApi";
import type { AppScreen, CapturedPhoto, PhotoTemplate, ProcessedPhotoResult } from "./types";

const GENERATION_COOLDOWN_MS = 5_000;
const LAST_GENERATION_AT_KEY = "fotos-de-ia:last-generation-at";

type AppModel = {
  screen: AppScreen;
  capturedPhoto?: CapturedPhoto;
  selectedStyle: PhotoTemplate;
  customPrompt: string;
  result?: ProcessedPhotoResult;
  errorMessage?: string;
  isProcessing: boolean;
  isGenerating: boolean;
};

const app = document.querySelector<HTMLElement>("#app");

if (!app) {
  throw new Error("Elemento principal do aplicativo nao foi encontrado.");
}

const rootElement: HTMLElement = app;

const model: AppModel = {
  screen: "home",
  selectedStyle: AI_STYLES[0],
  customPrompt: "",
  isProcessing: false,
  isGenerating: false,
};

let cameraController: CameraScreenController | undefined;
let processingController: { stop: () => void } | undefined;

mountDevUsageCounterPanel();
logApiConfiguration();
void initializeApp();

async function initializeApp(): Promise<void> {
  try {
    await Promise.all([
      loadCapturedPhoto().then((photo) => {
        model.capturedPhoto = photo;
      }),
      loadGeneratedResult().then((result) => {
        model.result = result;
      }),
    ]);
  } catch (error) {
    console.warn("Nao foi possivel restaurar a sessao anterior.", error);
  }

  showHome();
}

function showHome(): void {
  model.screen = "home";
  model.errorMessage = undefined;
  cameraController?.stop();
  cameraController = undefined;
  render(createHomeScreen({ onStart: showCamera }));
}

function showCamera(): void {
  model.screen = "camera";
  processingController?.stop();
  processingController = undefined;
  cameraController?.stop();
  cameraController = undefined;

  cameraController = createCameraScreen({
    onBack: showHome,
    onCapture: (photo) => {
      incrementDevUsageCounter("fotosTiradas");
      model.capturedPhoto = photo;
      model.result = undefined;
      void saveCapturedPhoto(photo).catch((error) => {
        window.alert(error instanceof Error ? error.message : "Nao foi possivel salvar a foto capturada.");
      });
      showStyleSelection();
    },
  });

  render(cameraController.element);
}

function showStyleSelection(): void {
  if (!model.capturedPhoto) {
    showCamera();
    return;
  }

  model.screen = "style-selection";
  model.errorMessage = undefined;
  model.isProcessing = false;
  model.isGenerating = false;
  processingController?.stop();
  processingController = undefined;
  cameraController?.stop();
  cameraController = undefined;

  render(
    showStyleSelectionState({
      photo: model.capturedPhoto,
      selectedStyle: model.selectedStyle,
      onSelectStyle: (style) => {
        model.selectedStyle = style;
        // Prevent an old custom or random prompt from leaking into later presets.
        if (style.id !== "prompt-personalizado") model.customPrompt = "";
        showStyleSelection();
      },
      customPrompt: model.customPrompt,
      onCustomPromptChange: (prompt) => {
        model.customPrompt = prompt;
      },
      onGenerate: () => void generateCurrentPhoto(),
      onRetake: startNewPhoto,
    }),
  );
}

async function generateCurrentPhoto(): Promise<void> {
  if (!model.capturedPhoto || model.isProcessing || model.isGenerating) return;

  const cooldownRemaining = getGenerationCooldownRemainingMs();
  if (cooldownRemaining > 0) {
    window.alert(`Aguarde mais ${Math.ceil(cooldownRemaining / 1000)} segundos antes de gerar outra imagem.`);
    return;
  }

  const styleForGeneration = getStyleForGeneration();
  model.screen = "processing";
  model.isProcessing = true;
  model.isGenerating = true;
  saveLastGenerationAt();
  const processing = showProcessingState(styleForGeneration);
  processingController = processing;
  render(processing.element);

  try {
    const result = await generatePhotoWithAiOrFallback(
      model.capturedPhoto,
      styleForGeneration,
      model.customPrompt,
    );
    try {
      await saveGeneratedResult(result);
      revokeResultUrls(model.result);
      model.result = (await loadGeneratedResult()) ?? result;
    } catch (storageError) {
      console.warn("Resultado gerado sem persistencia local.", storageError);
      model.result = {
        ...result,
        warning: appendWarning(
          result.warning,
          storageError instanceof Error
            ? storageError.message
            : "Nao foi possivel salvar o resultado no navegador.",
        ),
      };
    }
    showResult(model.result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Nao foi possivel processar sua imagem agora. Tente novamente.";
    showError(message);
  } finally {
    model.isProcessing = false;
    model.isGenerating = false;
    processingController?.stop();
    processingController = undefined;
  }
}

async function generatePhotoWithAiOrFallback(
  photo: CapturedPhoto,
  style: PhotoTemplate,
  customPrompt: string,
): Promise<ProcessedPhotoResult> {
  const photoForApi = await ensureDataUrlPhoto(photo);
  const optimizedPhotoDataUrl = await prepareImageForApi(photoForApi.dataUrl);

  try {
    const customPromptForApi = customPrompt.trim() || undefined;
    const aiResult = await generateAiPhoto(
      optimizedPhotoDataUrl,
      style.id,
      customPromptForApi,
    );
    const framedResult = await processPhotoLocally(
      {
        dataUrl: aiResult.imageUrl,
        createdAt: photoForApi.createdAt,
      },
      style,
      {
        includeDateTime: true,
        outputSize: "source",
      },
    );

    return {
      ...framedResult,
      originalImageUrl: photoForApi.dataUrl,
      aiGenerated: aiResult.aiGenerated,
      warning: aiResult.aiGenerated
        ? aiResult.warning ?? framedResult.warning
        : "A versao da IA nao foi gerada; exibimos uma alternativa local.",
    };
  } catch (error) {
    console.warn("Geracao com IA falhou; usando fallback local.", getTechnicalErrorMessage(error));

    const fallback = await processPhotoLocally(photoForApi, style, {
      includeDateTime: true,
      outputSize: "source",
    });
    const reason = getUserFacingErrorMessage(
      error,
      "A IA nao conseguiu gerar a imagem agora.",
    );

    return {
      ...fallback,
      aiGenerated: false,
      warning: `${reason} A versao da IA nao foi gerada; exibimos uma alternativa local.`,
    };
  }
}

function showResult(result = model.result): void {
  if (!result) {
    showError("Nenhuma imagem processada foi encontrada.");
    return;
  }

  model.screen = "result";
  model.result = result;
  render(
    showResultState({
      result,
      onNewPhoto: startNewPhoto,
      onBackHome: showHome,
      onChooseAnotherStyle: chooseAnotherStyle,
      onRegenerate: () => void generateCurrentPhoto(),
    }),
  );
}

function showError(message: string): void {
  model.screen = "error";
  model.errorMessage = message;
  render(
    showErrorState({
      message,
      onTryAgain: () => void generateCurrentPhoto(),
      onRetake: startNewPhoto,
    }),
  );
}

function startNewPhoto(): void {
  void clearSessionStorage();
  revokePhotoUrl(model.capturedPhoto);
  revokeResultUrls(model.result);
  model.capturedPhoto = undefined;
  model.result = undefined;
  model.errorMessage = undefined;
  model.selectedStyle = AI_STYLES[0];
  model.customPrompt = "";
  showCamera();
}

function chooseAnotherStyle(): void {
  revokeResultUrls(model.result);
  model.result = undefined;
  showStyleSelection();
}

function getStyleForGeneration(): PhotoTemplate {
  return model.selectedStyle;
}

function getGenerationCooldownRemainingMs(): number {
  let lastGenerationAt = 0;
  try {
    lastGenerationAt = Number(localStorage.getItem(LAST_GENERATION_AT_KEY) ?? 0);
  } catch {
    return 0;
  }

  if (!Number.isFinite(lastGenerationAt) || lastGenerationAt <= 0) return 0;

  return Math.max(0, GENERATION_COOLDOWN_MS - (Date.now() - lastGenerationAt));
}

function saveLastGenerationAt(): void {
  try {
    localStorage.setItem(LAST_GENERATION_AT_KEY, String(Date.now()));
  } catch {
    // localStorage can be unavailable in restricted browser contexts.
  }
}

async function ensureDataUrlPhoto(photo: CapturedPhoto): Promise<CapturedPhoto> {
  if (photo.dataUrl.startsWith("data:")) return photo;

  const blob = await imageSourceToBlob(photo.dataUrl);
  return {
    ...photo,
    dataUrl: await blobToDataUrl(blob),
  };
}

function appendWarning(currentWarning: string | undefined, nextWarning: string): string {
  return currentWarning ? `${currentWarning} ${nextWarning}` : nextWarning;
}

function revokePhotoUrl(photo?: CapturedPhoto): void {
  if (photo?.dataUrl.startsWith("blob:")) URL.revokeObjectURL(photo.dataUrl);
}

function revokeResultUrls(result?: ProcessedPhotoResult): void {
  if (!result) return;
  if (result.originalImageUrl.startsWith("blob:")) URL.revokeObjectURL(result.originalImageUrl);
  if (result.processedImageUrl.startsWith("blob:")) URL.revokeObjectURL(result.processedImageUrl);
  if (result.downloadUrl.startsWith("blob:") && result.downloadUrl !== result.processedImageUrl) {
    URL.revokeObjectURL(result.downloadUrl);
  }
}

function render(element: HTMLElement): void {
  clearElement(rootElement);
  rootElement.append(element);
}
